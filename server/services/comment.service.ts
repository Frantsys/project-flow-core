import "server-only";
import { Types } from "mongoose";
import { can } from "@/lib/permissions";
import { parseMentions } from "@/lib/mentions";
import { Comment, Workspace } from "../db/models";
import { fail } from "../lib/errors";
import { notify } from "./notification.service";
import { loadTask } from "./task.service";

/** Membros do workspace com nome, para achar as menções do texto. */
async function workspaceMembers(workspaceId: Types.ObjectId) {
  const ws = await Workspace.findById(workspaceId)
    .select("members.userId")
    .populate<{ members: { userId: { _id: Types.ObjectId; username: string } | null }[] }>(
      "members.userId",
      "username"
    )
    .lean();
  return (ws?.members ?? []).flatMap((m) =>
    m.userId ? [{ id: m.userId._id.toString(), name: m.userId.username }] : []
  );
}

/**
 * Comenta na tarefa. Quem foi mencionado com @Nome recebe "mencionou você"; criador, responsável e
 * quem já comentou recebem "comentou" (sem aviso duplicado para quem foi mencionado).
 */
export async function addComment(userId: string, taskId: string, content: string) {
  const { task, project, history, target } = await loadTask(taskId, userId);
  const { ids: mentions } = parseMentions(content, await workspaceMembers(project.workspaceId));

  const comment = await Comment.create({
    taskId: task._id,
    projectId: project._id,
    workspaceId: project.workspaceId,
    authorId: userId,
    content,
    mentions,
  });
  await history("CREATE", "COMMENT", {}, comment._id);

  const [where, previous] = await Promise.all([target(), Comment.distinct("authorId", { taskId: task._id })]);
  const base = { actorId: userId, workspaceId: project.workspaceId, taskId: task._id, ...where };
  const followers = [task.reporterId, task.assigneeId, ...previous]
    .filter(Boolean)
    .map(String)
    .filter((id) => !mentions.includes(id));
  await Promise.all([
    notify({ ...base, type: "MENTIONED", recipients: mentions }),
    notify({ ...base, type: "COMMENTED", recipients: followers }),
  ]);

  return { id: comment._id.toString() };
}

/** Edita o próprio comentário. Só avisa quem passou a ser mencionado agora. */
export async function editComment(userId: string, taskId: string, commentId: string, content: string) {
  const { task, project, target } = await loadTask(taskId, userId);
  const comment = await Comment.findOne({ _id: commentId, taskId: task._id }).lean();
  if (!comment) fail("Comentário não encontrado.");
  if (comment.authorId.toString() !== userId) fail("Você só pode editar os seus comentários.");

  const { ids: mentions } = parseMentions(content, await workspaceMembers(project.workspaceId));
  await Comment.updateOne({ _id: comment._id }, { $set: { content, mentions, editedAt: new Date() } });

  const before = new Set(comment.mentions.map(String));
  await notify({
    type: "MENTIONED",
    recipients: mentions.filter((id) => !before.has(id)),
    actorId: userId,
    workspaceId: project.workspaceId,
    taskId: task._id,
    ...(await target()),
  });

  return { id: commentId };
}

export async function deleteComment(userId: string, taskId: string, commentId: string) {
  const { task, role, history } = await loadTask(taskId, userId);

  const comment = await Comment.findOne({ _id: commentId, taskId: task._id }).select("authorId").lean();
  if (!comment) fail("Comentário não encontrado.");
  if (!can(role, "comment.deleteAny") && comment.authorId.toString() !== userId) {
    fail("Você só pode excluir os seus comentários.");
  }

  await Comment.deleteOne({ _id: comment._id });
  await history("DELETE", "COMMENT", {}, comment._id);

  return { id: commentId };
}
