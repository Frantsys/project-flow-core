import "server-only";
import { Types } from "mongoose";
import type { z } from "zod";
import dbConnect from "@/lib/db";
import { can } from "@/lib/permissions";
import { Comment, Project, Sprint, Task, User, Workspace } from "../db/models";
import { PersonDTO, TaskDetailDTO, TaskPriority, TaskType } from "../db/types";
import { requirePermission } from "./permission.service";
import { dateOnly, toDate } from "../lib/dates";
import { fail } from "../lib/errors";
import { placeTask, rankAtEnd } from "../lib/rank";
import type { createTaskSchema, moveTaskSchema, updateTaskSchema } from "../schemas";
import { findHistory, recordHistory } from "./history.service";
import { notify } from "./notification.service";
import { trashTask } from "./trash.service";

interface PersonLean {
  _id: Types.ObjectId;
  username: string;
  image?: string | null;
}

interface TaskDetailLean {
  _id: Types.ObjectId;
  code: string;
  title: string;
  description?: string;
  type: TaskType;
  statusId: Types.ObjectId;
  rank?: string;
  priority: TaskPriority;
  storyPoints?: number | null;
  tags?: string[];
  aiSummary?: string | null;
  dueDate?: Date | null;
  sprintId?: { _id: Types.ObjectId; name: string } | null;
  assigneeId?: PersonLean | null;
  reporterId?: PersonLean | null;
  subtasks: {
    _id: Types.ObjectId;
    title: string;
    isCompleted: boolean;
    generatedByAi: boolean;
    order: number;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const person = (p?: PersonLean | null): PersonDTO | null =>
  p ? { id: p._id.toString(), name: p.username, image: p.image ?? null } : null;

/**
 * Detalhe completo de uma tarefa pelo código (PF-12), validando que o usuário é membro do workspace.
 */
export async function getTaskDetail(
  workspaceSlug: string,
  projectKey: string,
  code: string,
  userId: string
): Promise<TaskDetailDTO | null> {
  if (!Types.ObjectId.isValid(userId)) return null;
  await dbConnect();

  const workspace = await Workspace.findOne({
    slug: workspaceSlug.trim().toLowerCase(),
    "members.userId": userId,
  })
    .select("_id")
    .lean<{ _id: Types.ObjectId }>();
  if (!workspace) return null;

  const project = await Project.findOne({ workspaceId: workspace._id, key: projectKey.trim().toUpperCase() })
    .select("_id")
    .lean<{ _id: Types.ObjectId }>();
  if (!project) return null;

  const task = await Task.findOne({ projectId: project._id, code: code.trim().toUpperCase() })
    .populate("sprintId", "name")
    .populate("assigneeId", "username image")
    .populate("reporterId", "username image")
    .lean<TaskDetailLean>();
  if (!task) return null;

  const [history, comments, projectTags] = await Promise.all([
    findHistory({ targetId: task._id }, 30),
    Comment.find({ taskId: task._id })
      .sort({ createdAt: 1 })
      .limit(200)
      .populate<{ authorId: PersonLean | null }>("authorId", "username image")
      .lean(),
    Task.distinct("tags", { projectId: project._id }) as Promise<string[]>,
  ]);

  return {
    id: task._id.toString(),
    code: task.code,
    title: task.title,
    description: task.description ?? "",
    type: task.type,
    statusId: task.statusId.toString(),
    rank: task.rank ?? "",
    priority: task.priority,
    storyPoints: task.storyPoints ?? null,
    dueDate: task.dueDate ? new Date(task.dueDate).toISOString() : null,
    tags: task.tags ?? [],
    projectTags: projectTags.sort((a, b) => a.localeCompare(b, "pt-BR")),
    aiSummary: task.aiSummary ?? null,
    sprint: task.sprintId ? { id: task.sprintId._id.toString(), name: task.sprintId.name } : null,
    assignee: person(task.assigneeId),
    reporter: person(task.reporterId),
    subtasks: [...task.subtasks]
      .sort((a, b) => a.order - b.order)
      .map((s) => ({
        id: s._id.toString(),
        title: s.title,
        isCompleted: s.isCompleted,
        generatedByAi: s.generatedByAi,
      })),
    comments: comments.map((c) => ({
      id: c._id.toString(),
      content: c.content,
      createdAt: c.createdAt.toISOString(),
      editedAt: c.editedAt ? c.editedAt.toISOString() : null,
      author: person(c.authorId),
    })),
    history,
    createdAt: new Date(task.createdAt).toISOString(),
    updatedAt: new Date(task.updatedAt).toISOString(),
  };
}

interface ProjectForTaskLean {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  key: string;
  statuses: { _id: Types.ObjectId; name: string; category: string }[];
}

/** Procura o status no projeto pelo id (string). */
const findStatus = (project: ProjectForTaskLean, id: string | null | undefined) =>
  id ? project.statuses.find((s) => s._id.toString() === id) : undefined;

interface TaskLean {
  _id: Types.ObjectId;
  projectId: Types.ObjectId;
  reporterId: Types.ObjectId;
  code: string;
  title: string;
  description?: string;
  type: string;
  statusId: Types.ObjectId;
  priority: string;
  storyPoints?: number | null;
  dueDate?: Date | null;
  tags?: string[];
  assigneeId?: Types.ObjectId | null;
  sprintId?: Types.ObjectId | null;
  subtasks: { _id: Types.ObjectId; title: string; isCompleted: boolean; order: number }[];
}

type HistoryDetails = {
  targetTitle?: string;
  field?: string;
  oldValue?: string | null;
  newValue?: string | null;
};

/**
 * Carrega tarefa + projeto e confere que o usuário é membro do workspace.
 * Toda action de tarefa passa por aqui, então a regra de acesso fica num lugar só.
 */
export async function loadTask(taskId: string, userId: string) {
  await dbConnect();

  const task = await Task.findById(taskId).lean<TaskLean>();
  if (!task) fail("Tarefa não encontrada.");

  const project = await Project.findById(task.projectId)
    .select("workspaceId key statuses")
    .lean<ProjectForTaskLean>();
  if (!project) fail("Projeto não encontrado.");

  const role = await requirePermission(project.workspaceId.toString(), userId, "task.edit");

  const history = (
    action: "CREATE" | "MODIFY" | "DELETE",
    targetType: "TASK" | "SUBTASK" | "COMMENT",
    details: HistoryDetails,
    targetId: Types.ObjectId | string = task._id
  ) =>
    recordHistory({
      workspaceId: project.workspaceId,
      projectId: project._id,
      userId,
      actorRole: role,
      action,
      targetType,
      targetId,
      parentId: targetType === "TASK" ? null : task._id,
      details: { targetTitle: `${task.code} ${task.title}`, ...details },
    });

  /** Endereço da tarefa e título como aparecem nas notificações. */
  const target = async () => {
    const ws = await Workspace.findById(project.workspaceId).select("slug").lean();
    return {
      title: `${task.code} ${task.title}`,
      href: `/w/${ws?.slug}/projects/${project.key}/tasks/${task.code}`,
    };
  };

  return { task, project, role, history, target };
}

export type LoadedTask = Awaited<ReturnType<typeof loadTask>>;

/**
 * Cria uma tarefa no projeto. Qualquer membro do workspace pode criar.
 * O código (PF-12) vem do contador `taskSequence` do projeto, incrementado de forma atômica.
 */
export async function createTask(
  userId: string,
  { projectId, title, type, priority, storyPoints, dueDate, statusId }: z.output<typeof createTaskSchema>
) {
  await dbConnect();

  const project = await Project.findById(projectId)
    .select("workspaceId key statuses")
    .lean<ProjectForTaskLean>();
  if (!project) fail("Projeto não encontrado.");

  const role = await requirePermission(project.workspaceId.toString(), userId, "task.edit");

  // sem escolha: o primeiro status "A fazer" (ou o primeiro da lista)
  const status = statusId
    ? findStatus(project, statusId)
    : (project.statuses.find((s) => s.category === "TODO") ?? project.statuses[0]);
  if (!status) {
    fail("Status inválido para este projeto.", { statusId: ["Escolha um dos status do projeto."] });
  }

  // $inc é atômico: duas criações simultâneas nunca recebem o mesmo número; a posição não depende dele
  const [counter, rank] = await Promise.all([
    Project.findByIdAndUpdate(projectId, { $inc: { taskSequence: 1 } }, { returnDocument: "after" })
      .select("taskSequence")
      .lean<{ taskSequence: number }>(),
    rankAtEnd(project._id, status._id),
  ]);
  if (!counter) fail("Projeto não encontrado.");

  const code = `${project.key}-${counter.taskSequence}`;
  const task = await Task.create({
    projectId,
    reporterId: userId,
    code,
    title,
    type,
    priority,
    statusId: status._id,
    rank,
    storyPoints: storyPoints ?? null,
    dueDate: dueDate ? toDate(dueDate) : null,
  });

  await recordHistory({
    workspaceId: project.workspaceId,
    projectId: project._id,
    userId,
    actorRole: role,
    action: "CREATE",
    targetType: "TASK",
    targetId: task._id,
    details: { targetTitle: `${code} ${title}` },
  });

  return { id: task._id.toString(), code };
}

/**
 * Edita qualquer campo da tarefa. Só grava o que mudou e registra uma entrada de histórico por campo.
 * Responsável precisa ser membro do workspace; sprint precisa ser do mesmo projeto e não concluída.
 * `changed` diz à action se precisa revalidar.
 */
export async function updateTask(userId: string, data: z.output<typeof updateTaskSchema>) {
  const { task, project, history, target } = await loadTask(data.taskId, userId);

  const set: Record<string, unknown> = {};
  const changes: HistoryDetails[] = [];
  const track = (
    field: string,
    key: string,
    oldValue: unknown,
    newValue: unknown,
    label?: [string | null, string | null]
  ) => {
    if ((oldValue ?? null) === (newValue ?? null)) return;
    set[key] = newValue;
    changes.push({
      field,
      oldValue: label ? label[0] : oldValue == null ? null : String(oldValue),
      newValue: label ? label[1] : newValue == null ? null : String(newValue),
    });
  };

  if (data.title !== undefined) track("title", "title", task.title, data.title);
  if (data.description !== undefined && (task.description ?? "") !== data.description) {
    // descrição longa: o histórico guarda só que ela mudou, não o texto inteiro
    set.description = data.description;
    changes.push({ field: "description", oldValue: null, newValue: null });
  }
  if (data.type !== undefined) track("type", "type", task.type, data.type);
  if (data.priority !== undefined) track("priority", "priority", task.priority, data.priority);
  if (data.storyPoints !== undefined)
    track("storyPoints", "storyPoints", task.storyPoints ?? null, data.storyPoints);
  if (data.statusId !== undefined) {
    const next = findStatus(project, data.statusId);
    if (!next) fail("Status inválido para este projeto.");
    // o histórico guarda os nomes do momento, para continuar legível se o status for renomeado
    const current = findStatus(project, task.statusId.toString());
    track("status", "statusId", task.statusId.toString(), data.statusId, [current?.name ?? null, next.name]);
    // trocou de coluna pelo menu ou pelo painel: entra no fim da nova coluna
    if (set.statusId) set.rank = await rankAtEnd(project._id, next._id);
  }
  if (data.dueDate !== undefined) {
    const oldDue = dateOnly(task.dueDate);
    if (oldDue !== data.dueDate) {
      set.dueDate = data.dueDate ? toDate(data.dueDate) : null;
      changes.push({ field: "dueDate", oldValue: oldDue, newValue: data.dueDate });
    }
  }

  if (data.tags !== undefined) {
    const old = (task.tags ?? []).join(", ");
    const next = data.tags.join(", ");
    if (old !== next) {
      set.tags = data.tags;
      changes.push({ field: "tags", oldValue: old || null, newValue: next || null });
    }
  }

  if (data.assigneeId !== undefined) {
    const oldId = task.assigneeId?.toString() ?? null;
    if (oldId !== data.assigneeId) {
      if (data.assigneeId) {
        const isMember = await Workspace.exists({
          _id: project.workspaceId,
          "members.userId": data.assigneeId,
        });
        if (!isMember) fail("O responsável precisa ser membro do workspace.");
      }
      const ids = [oldId, data.assigneeId].filter(Boolean) as string[];
      const people = await User.find({ _id: { $in: ids } })
        .select("username")
        .lean<{ _id: Types.ObjectId; username: string }[]>();
      const name = (id: string | null) =>
        id ? (people.find((p) => p._id.toString() === id)?.username ?? null) : null;
      track("assignee", "assigneeId", oldId, data.assigneeId, [name(oldId), name(data.assigneeId)]);
    }
  }

  if (data.sprintId !== undefined) {
    const oldId = task.sprintId?.toString() ?? null;
    if (oldId !== data.sprintId) {
      const ids = [oldId, data.sprintId].filter(Boolean) as string[];
      const sprints = await Sprint.find({ _id: { $in: ids }, projectId: project._id })
        .select("name status")
        .lean<{ _id: Types.ObjectId; name: string; status: string }[]>();
      const target = sprints.find((s) => s._id.toString() === data.sprintId);
      if (data.sprintId && !target) fail("Sprint não encontrada neste projeto.");
      if (target?.status === "COMPLETED") fail("Não é possível adicionar tarefas a uma sprint concluída.");
      const name = (id: string | null) =>
        id ? (sprints.find((s) => s._id.toString() === id)?.name ?? null) : null;
      track("sprint", "sprintId", oldId, data.sprintId, [name(oldId), name(data.sprintId)]);
    }
  }

  if (changes.length > 0) {
    await Task.updateOne({ _id: task._id }, { $set: set }, { runValidators: true });
    await Promise.all(changes.map((c) => history("MODIFY", "TASK", c)));
    if (set.assigneeId) {
      await notify({
        type: "ASSIGNED",
        recipients: [String(set.assigneeId)],
        actorId: userId,
        workspaceId: project.workspaceId,
        taskId: task._id,
        ...(await target()),
      });
    }
  }

  return { id: data.taskId, changed: changes.length > 0 };
}

/**
 * Arrastar e soltar: põe a tarefa na coluna `statusId`, logo abaixo de `afterTaskId`
 * (null = topo). Mudança de coluna entra no histórico como mudança de status.
 */
export async function moveTask(
  userId: string,
  { taskId, statusId, afterTaskId, toEnd }: z.output<typeof moveTaskSchema>
) {
  const { task, project, history } = await loadTask(taskId, userId);
  const next = findStatus(project, statusId);
  if (!next) fail("Status inválido para este projeto.");
  if (afterTaskId === taskId) fail("Posição inválida.");

  if (task.statusId.toString() !== statusId) {
    await Task.updateOne({ _id: task._id }, { $set: { statusId: next._id } });
    await history("MODIFY", "TASK", {
      field: "status",
      oldValue: findStatus(project, task.statusId.toString())?.name ?? null,
      newValue: next.name,
    });
  }
  let rank: string;
  if (toEnd) {
    rank = await rankAtEnd(project._id, next._id);
    await Task.updateOne({ _id: task._id }, { $set: { rank } });
  } else {
    rank = await placeTask(task, next._id, afterTaskId ?? null);
  }

  return { id: taskId, statusId, rank };
}

/**
 * Manda a tarefa para a lixeira (restaurável por 30 dias). Membros comuns só excluem tarefas que
 * eles mesmos criaram. Devolve o id do item da lixeira para o "Desfazer".
 */
export async function deleteTask(userId: string, taskId: string) {
  const { task, project, role, history } = await loadTask(taskId, userId);
  if (!can(role, "task.deleteAny") && task.reporterId.toString() !== userId) {
    fail("Só quem criou a tarefa, um admin ou o dono pode excluí-la.");
  }

  const trashId = await trashTask(task, project.workspaceId, userId);
  await history("DELETE", "TASK", {});

  return { id: taskId, trashId };
}
