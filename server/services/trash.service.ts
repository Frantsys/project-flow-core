import "server-only";
import { Types } from "mongoose";
import dbConnect from "@/lib/db";
import { can } from "@/lib/permissions";
import {
  Comment,
  DocumentModel,
  Notification,
  Task,
  TRASH_DAYS,
  TrashItem,
  Workspace,
  type WorkspaceRole,
  Project,
  Sprint,
} from "../db/models";
import type { TrashItemDTO } from "../db/types";
import type { z } from "zod";
import { fail } from "../lib/errors";
import { requirePermission } from "./permission.service";
import { rankAtEnd } from "../lib/rank";
import { recordHistory } from "./history.service";
import type { trashItemIdSchema } from "../schemas";
import { inTransaction } from "../lib/transaction";

/** Tira a tarefa (com os comentários) do projeto e guarda na lixeira. Devolve o id do item. */
export async function trashTask(
  task: { _id: Types.ObjectId; projectId: Types.ObjectId; code: string; title: string },
  workspaceId: Types.ObjectId,
  userId: string
) {
  const [raw, comments] = await Promise.all([
    Task.findById(task._id).lean(),
    Comment.find({ taskId: task._id }).lean(),
  ]);
  let id = "";
  await inTransaction(async (session) => {
    const [item] = await TrashItem.create(
      [
        {
          workspaceId,
          projectId: task.projectId,
          kind: "TASK",
          title: `${task.code} ${task.title}`,
          deletedBy: userId,
          items: [raw],
          comments,
        },
      ],
      { session }
    );
    id = item!._id.toString();
    await Task.deleteOne({ _id: task._id }, { session });
    await Comment.deleteMany({ taskId: task._id }, { session });
  });
  // avisos apontam para a tarefa; não voltam com ela
  await Notification.deleteMany({ taskId: task._id });
  return id;
}

/** Guarda o documento e a subárvore dele (ids[0] é o documento excluído) na lixeira. */
export async function trashDocuments(
  ids: Types.ObjectId[],
  doc: { workspaceId: Types.ObjectId; projectId?: Types.ObjectId | null; title: string },
  userId: string
) {
  const docs = await DocumentModel.find({ _id: { $in: ids } }).lean();
  const order = new Map(ids.map((id, i) => [id.toString(), i]));
  docs.sort((a, b) => order.get(a._id.toString())! - order.get(b._id.toString())!);
  let id = "";
  await inTransaction(async (session) => {
    const [item] = await TrashItem.create(
      [
        {
          workspaceId: doc.workspaceId,
          projectId: doc.projectId ?? null,
          kind: "DOCUMENT",
          title: doc.title,
          deletedBy: userId,
          items: docs,
        },
      ],
      { session }
    );
    id = item!._id.toString();
    await DocumentModel.deleteMany({ _id: { $in: ids } }, { session });
  });
  return { id, deleted: docs.length };
}

/** Quem pode restaurar: documentos, qualquer membro (todos podem excluí-los); tarefas, quem excluiu ou um admin. */
export const canRestore = (role: WorkspaceRole, kind: string, deletedBy: string, userId: string) =>
  kind === "DOCUMENT" || can(role, "task.deleteAny") || deletedBy === userId;

/** Itens da lixeira do workspace, mais recentes primeiro, para quem é membro. */
export async function getTrash(workspaceId: string, userId: string): Promise<TrashItemDTO[] | null> {
  if (!Types.ObjectId.isValid(workspaceId) || !Types.ObjectId.isValid(userId)) return null;
  await dbConnect();
  const ws = await Workspace.findOne({ _id: workspaceId, "members.userId": userId })
    .select("members")
    .lean<{ members: { userId: Types.ObjectId; role: WorkspaceRole }[] }>();
  const role = ws?.members.find((m) => m.userId.toString() === userId)?.role;
  if (!role) return null;

  const items = await TrashItem.find({ workspaceId })
    .select("kind title deletedBy createdAt")
    .sort({ createdAt: -1 })
    .limit(200)
    .populate<{ deletedBy: { _id: Types.ObjectId; username: string } | null }>("deletedBy", "username")
    .lean();

  return items.map((item) => {
    const by = item.deletedBy?._id.toString() ?? "";
    return {
      id: item._id.toString(),
      kind: item.kind,
      title: item.title,
      deletedBy: item.deletedBy?.username ?? null,
      deletedAt: item.createdAt.toISOString(),
      expiresAt: new Date(item.createdAt.getTime() + TRASH_DAYS * 86_400_000).toISOString(),
      canRestore: canRestore(role, item.kind, by, userId),
    };
  });
}

type Raw = Record<string, unknown> & { _id: Types.ObjectId };

/**
 * Devolve o item da lixeira ao lugar. O que mudou enquanto ele estava lá é ajustado em vez de
 * impedir a volta: sprint excluída ou responsável que saiu ficam vazios, coluna removida vira a
 * primeira do quadro, documento-pai excluído faz o documento voltar para a raiz.
 */
export async function restoreTrashItem(userId: string, input: z.output<typeof trashItemIdSchema>) {
  const { trashId } = input;
  await dbConnect();
  const item = await TrashItem.findById(trashId).lean();
  if (!item) fail("Este item não está mais na lixeira.");

  const role = await requirePermission(item.workspaceId.toString(), userId, "task.edit");
  if (!canRestore(role, item.kind, item.deletedBy.toString(), userId)) {
    fail("Só quem excluiu a tarefa, um admin ou o dono pode restaurá-la.");
  }

  const items = item.items as Raw[];
  const comments = item.comments as Raw[];
  const root = items[0];
  if (!root) fail("Este item da lixeira está vazio.");

  if (item.kind === "TASK") {
    const project = await Project.findById(item.projectId)
      .select("statuses")
      .lean<{ _id: Types.ObjectId; statuses: { _id: Types.ObjectId; category: string }[] }>();
    if (!project) fail("O projeto desta tarefa foi excluído.");
    const statusOk = project.statuses.some((s) => s._id.equals(root.statusId as Types.ObjectId));
    if (!statusOk) root.statusId = project.statuses[0]!._id;
    if (root.sprintId && !(await Sprint.exists({ _id: root.sprintId, projectId: project._id }))) {
      root.sprintId = null;
    }
    if (
      root.assigneeId &&
      !(await Workspace.exists({ _id: item.workspaceId, "members.userId": root.assigneeId }))
    ) {
      root.assigneeId = null;
    }
    root.rank = await rankAtEnd(project._id, root.statusId as Types.ObjectId);
  } else {
    const parentGone = root.parentDocId && !(await DocumentModel.exists({ _id: root.parentDocId }));
    if (parentGone) root.parentDocId = null;
    if (root.projectId && !(await Project.exists({ _id: root.projectId }))) {
      for (const doc of items) doc.projectId = null;
    }
  }

  await inTransaction(async (session) => {
    // pela collection, sem o Mongoose: os documentos voltam como eram, com _id e datas originais
    const target = item.kind === "TASK" ? Task : DocumentModel;
    await target.collection.insertMany(items, { session });
    if (comments.length > 0) await Comment.collection.insertMany(comments, { session });
    await TrashItem.deleteOne({ _id: item._id }, { session });
  });

  await recordHistory({
    workspaceId: item.workspaceId,
    projectId: item.projectId,
    userId,
    actorRole: role,
    action: "MODIFY",
    targetType: item.kind,
    targetId: root._id,
    details: { targetTitle: item.title, field: "restored" },
  });

  return { kind: item.kind, id: root._id.toString() };
}
