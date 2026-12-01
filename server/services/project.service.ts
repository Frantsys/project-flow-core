import dbConnect from "@/lib/db";
import { STATUS_COLORS, type StatusColor } from "@/lib/status-colors";
import { Types } from "mongoose";
import {
  Workspace,
  Project,
  Sprint,
  Task,
  ChangeHistory,
  Comment,
  DocumentModel,
  SavedView,
  TrashItem,
} from "../db/models";
import {
  ProjectDetailsDTO,
  ProjectDTO,
  ProjectSprintSummaryDTO,
  SprintStatus,
  StatusDTO,
  TaskDTO,
  TaskPriority,
  TaskType,
} from "../db/types";
import "server-only";
import type { z } from "zod";
import { fail, isDuplicateKey } from "../lib/errors";
import { requirePermission } from "./permission.service";
import { recordHistory } from "./history.service";
import { deleteAttachmentsWhere } from "./attachment.service";
import type {
  createProjectSchema,
  updateProjectSchema,
  deleteProjectSchema,
  updateProjectStatusesSchema,
} from "../schemas";
import { inTransaction } from "../lib/transaction";

interface WorkspaceIdLean {
  _id: Types.ObjectId;
}

type StatusLean = {
  _id: Types.ObjectId;
  name: string;
  category: StatusDTO["category"];
  color?: string | null;
  wipLimit?: number | null;
};

export const toStatusDTO = (s: StatusLean): StatusDTO => ({
  id: s._id.toString(),
  name: s.name,
  category: s.category,
  color: s.color && s.color in STATUS_COLORS ? (s.color as StatusColor) : null,
  wipLimit: s.wipLimit ?? null,
});

interface ProjectLean {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  name: string;
  key: string;
  description?: string | null;
  statuses: StatusLean[];
  taskSequence: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Lista todos os projetos de um workspace validando se o usuário é membro.
 * Retorna `null` caso o workspace não exista ou o usuário não tenha acesso.
 */
export async function getProjectsByWorkspaceSlug(
  workspaceSlug: string,
  userId: string
): Promise<ProjectDTO[] | null> {
  if (!workspaceSlug || !Types.ObjectId.isValid(userId)) {
    return null;
  }

  await dbConnect();

  const workspace = await Workspace.findOne({
    slug: workspaceSlug.trim().toLowerCase(),
    "members.userId": userId,
  })
    .select("_id")
    .lean<WorkspaceIdLean>();

  if (!workspace) {
    return null;
  }

  const projects = await Project.find({ workspaceId: workspace._id })
    .select("_id workspaceId name key description statuses taskSequence createdAt updatedAt")
    .sort({ createdAt: 1 })
    .lean<ProjectLean[]>();

  return projects.map((project) => ({
    id: project._id.toString(),
    workspaceId: project.workspaceId.toString(),
    name: project.name,
    key: project.key,
    description: project.description ?? null,
    statuses: (project.statuses ?? []).map(toStatusDTO),
    taskSequence: project.taskSequence ?? 0,
    createdAt: new Date(project.createdAt).toISOString(),
    updatedAt: new Date(project.updatedAt).toISOString(),
  }));
}

interface ProjectBaseLean {
  _id: Types.ObjectId;
  name: string;
  key: string;
  description?: string | null;
  statuses: StatusLean[];
}

interface PopulatedTaskLean {
  _id: Types.ObjectId;
  code: string;
  title: string;
  type: TaskType;
  statusId: Types.ObjectId;
  rank?: string;
  priority: TaskPriority;
  storyPoints?: number | null;
  dueDate?: Date | null;
  tags?: string[];
  sprintId?: { _id: Types.ObjectId; name: string } | null;
  assigneeId?: { _id: Types.ObjectId; username: string; image?: string | null } | null;
}

interface SprintSummaryLean {
  _id: Types.ObjectId;
  name: string;
  goal?: string;
  status: SprintStatus;
  startDate?: Date | null;
  endDate?: Date | null;
}

/**
 * Busca os detalhes completos de um projeto para montagem do quadro Kanban,
 * garantindo que o usuário autenticado seja membro do workspace.
 */
export async function getProjectByKey(
  workspaceSlug: string,
  projectKey: string,
  userId: string
): Promise<ProjectDetailsDTO | null> {
  if (!workspaceSlug || !projectKey || !Types.ObjectId.isValid(userId)) {
    return null;
  }

  await dbConnect();

  // 1. Valida acesso de membro no workspace
  const workspace = await Workspace.findOne({
    slug: workspaceSlug.trim().toLowerCase(),
    "members.userId": userId,
  })
    .select("_id")
    .lean<{ _id: Types.ObjectId }>();

  if (!workspace) {
    return null;
  }

  // 2. Busca o projeto pela key dentro do workspace
  const project = await Project.findOne({
    workspaceId: workspace._id,
    key: projectKey.trim().toUpperCase(),
  })
    .select("_id name key description statuses")
    .lean<ProjectBaseLean>();

  if (!project) {
    return null;
  }

  // 3. Carrega tasks (com sprint e assignee populados) e sprints em paralelo
  const [rawTasks, rawSprints] = await Promise.all([
    Task.find({ projectId: project._id })
      .select("_id code title type statusId rank priority storyPoints dueDate tags sprintId assigneeId")
      .populate("sprintId", "name")
      .populate("assigneeId", "username image")
      .sort({ rank: 1, createdAt: 1 })
      .lean<PopulatedTaskLean[]>(),

    Sprint.find({ projectId: project._id })
      .select("name goal status startDate endDate")
      .sort({ createdAt: 1 })
      .lean<SprintSummaryLean[]>(),
  ]);

  const tasks: TaskDTO[] = rawTasks.map((task) => ({
    id: task._id.toString(),
    code: task.code,
    title: task.title,
    type: task.type,
    statusId: task.statusId.toString(),
    rank: task.rank ?? "",
    priority: task.priority,
    storyPoints: task.storyPoints ?? null,
    dueDate: task.dueDate ? new Date(task.dueDate).toISOString() : null,
    tags: task.tags ?? [],
    sprint: task.sprintId ? { id: task.sprintId._id.toString(), name: task.sprintId.name } : null,
    assignee: task.assigneeId
      ? {
          id: task.assigneeId._id.toString(),
          name: task.assigneeId.username,
          image: task.assigneeId.image ?? null,
        }
      : null,
  }));

  const sprints: ProjectSprintSummaryDTO[] = rawSprints.map((sprint) => ({
    id: sprint._id.toString(),
    name: sprint.name,
    goal: sprint.goal ?? "",
    status: sprint.status,
    startDate: sprint.startDate ? new Date(sprint.startDate).toISOString() : null,
    endDate: sprint.endDate ? new Date(sprint.endDate).toISOString() : null,
  }));

  return {
    id: project._id.toString(),
    workspaceId: workspace._id.toString(),
    name: project.name,
    key: project.key,
    description: project.description ?? null,
    statuses: (project.statuses ?? []).map(toStatusDTO),
    tasks,
    sprints,
  };
}

interface ProjectLean {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  key: string;
  name: string;
  description?: string | null;
}

interface IdOnlyLean {
  _id: Types.ObjectId;
}

/** Projeto existente + papel do usuário (só dono e admin mexem na estrutura do projeto). */
async function loadProjectForManager(projectId: string, userId: string) {
  await dbConnect();
  const project = await Project.findById(projectId)
    .select("workspaceId key name description")
    .lean<ProjectLean>();
  if (!project) fail("Projeto não encontrado.");

  const role = await requirePermission(project.workspaceId.toString(), userId, "project.manage");
  return { project, role };
}

export async function createProject(userId: string, input: z.output<typeof createProjectSchema>) {
  const { workspaceId, name, key, description } = input;
  const role = await requirePermission(workspaceId, userId, "project.manage");
  await dbConnect();

  let project;
  try {
    project = await Project.create({ workspaceId, name, key, ...(description ? { description } : {}) });
  } catch (error) {
    if (isDuplicateKey(error)) {
      fail("Já existe um projeto com essa chave neste workspace.", {
        key: ["Esta chave já está em uso neste workspace."],
      });
    }
    throw error;
  }

  await recordHistory({
    workspaceId,
    projectId: project._id,
    userId,
    actorRole: role,
    action: "CREATE",
    targetType: "PROJECT",
    targetId: project._id,
    details: { targetTitle: `${project.key} · ${project.name}` },
  });

  return { id: project._id.toString(), name: project.name, key: project.key };
}

export async function updateProject(userId: string, input: z.output<typeof updateProjectSchema>) {
  const { projectId, name, description } = input;
  const { project, role } = await loadProjectForManager(projectId, userId);

  const set: { name?: string; description?: string | null } = {};
  if (name !== undefined) set.name = name;
  if (description !== undefined) set.description = description || null;

  const updated = await Project.findByIdAndUpdate(
    projectId,
    { $set: set },
    { returnDocument: "after", runValidators: true }
  )
    .select("_id name key description")
    .lean<ProjectLean>();
  if (!updated) fail("Projeto não encontrado.");

  const targetTitle = `${updated.key} · ${updated.name}`;
  await recordHistory({
    workspaceId: project.workspaceId,
    projectId: project._id,
    userId,
    actorRole: role,
    action: "MODIFY",
    targetType: "PROJECT",
    targetId: project._id,
    details:
      name !== undefined && name !== project.name
        ? { targetTitle, field: "name", oldValue: project.name, newValue: updated.name }
        : { targetTitle },
  });

  return {
    id: updated._id.toString(),
    name: updated.name,
    key: updated.key,
    description: updated.description ?? null,
  };
}

/**
 * Exclui o projeto e tudo que pertence a ele (tarefas, sprints, documentos e o histórico deles)
 * numa transação: o Mongo não tem exclusão em cascata.
 */
export async function deleteProject(userId: string, input: z.output<typeof deleteProjectSchema>) {
  const { projectId } = input;
  const { project, role } = await loadProjectForManager(projectId, userId);

  const [tasks, sprints, documents, trashedDocs] = await Promise.all([
    Task.find({ projectId }).select("_id").lean<IdOnlyLean[]>(),
    Sprint.find({ projectId }).select("_id").lean<IdOnlyLean[]>(),
    DocumentModel.find({ projectId }).select("_id").lean<IdOnlyLean[]>(),
    TrashItem.find({ projectId, kind: "DOCUMENT" }).select("items._id").lean<{ items: IdOnlyLean[] }[]>(),
  ]);
  const relatedIds = [project._id, ...tasks, ...sprints, ...documents].map((d) =>
    d instanceof Types.ObjectId ? d : d._id
  );

  await inTransaction(async (session) => {
    await Task.deleteMany({ projectId }, { session });
    await Comment.deleteMany({ projectId }, { session });
    await Sprint.deleteMany({ projectId }, { session });
    await DocumentModel.deleteMany({ projectId }, { session });
    await TrashItem.deleteMany({ projectId }, { session });
    await SavedView.deleteMany({ projectId }, { session });
    await ChangeHistory.deleteMany(
      { $or: [{ parentId: project._id }, { targetId: { $in: relatedIds } }] },
      { session }
    );
    await Project.deleteOne({ _id: projectId }, { session });
  });
  // GridFS não entra na transação: os anexos saem depois que os documentos já não existem
  await deleteAttachmentsWhere({
    documentIds: [...documents, ...trashedDocs.flatMap((t) => t.items)].map((d) => d._id),
  });

  // depois da transação (que apaga o histórico do projeto) e sem projectId: fica no feed do workspace
  await recordHistory({
    workspaceId: project.workspaceId,
    projectId: null,
    userId,
    actorRole: role,
    action: "DELETE",
    targetType: "PROJECT",
    targetId: project._id,
    details: { targetTitle: `${project.key} · ${project.name}` },
  });

  return { id: projectId };
}

/**
 * Substitui as colunas do quadro (nome, categoria e ordem). Status removidos levam as tarefas
 * para o primeiro status restante da mesma categoria (ou o primeiro da lista), na mesma transação.
 */
export async function updateProjectStatuses(
  userId: string,
  input: z.output<typeof updateProjectStatusesSchema>
) {
  const { projectId, statuses, moveTasksTo = {} } = input;
  const { project, role } = await loadProjectForManager(projectId, userId);
  const current = (await Project.findById(projectId).select("statuses").lean())?.statuses ?? [];
  const currentIds = new Set(current.map((s) => s._id.toString()));
  if (statuses.some((s) => s.id && !currentIds.has(s.id))) fail("Um dos status não pertence ao projeto.");

  const byId = new Map(current.map((s) => [s._id.toString(), s]));
  const next = statuses.map((s) => {
    const before = s.id ? byId.get(s.id) : undefined;
    return {
      _id: s.id ? new Types.ObjectId(s.id) : new Types.ObjectId(),
      name: s.name,
      category: s.category,
      color: s.color !== undefined ? s.color : (before?.color ?? null),
      wipLimit: s.wipLimit !== undefined ? s.wipLimit : (before?.wipLimit ?? null),
    };
  });
  const kept = new Set(next.map((s) => s._id.toString()));
  const removed = current.filter((s) => !kept.has(s._id.toString()));

  let moved = 0;
  await inTransaction(async (session) => {
    moved = 0;
    for (const gone of removed) {
      const chosen = next.find((s) => s._id.toString() === moveTasksTo[gone._id.toString()]);
      const target = chosen ?? next.find((s) => s.category === gone.category) ?? next[0]!;
      const result = await Task.updateMany(
        { projectId: project._id, statusId: gone._id },
        { $set: { statusId: target._id } },
        { session }
      );
      moved += result.modifiedCount;
    }
    await Project.updateOne({ _id: project._id }, { $set: { statuses: next } }, { session });
  });

  await recordHistory({
    workspaceId: project.workspaceId,
    projectId: project._id,
    userId,
    actorRole: role,
    action: "MODIFY",
    targetType: "PROJECT",
    targetId: project._id,
    details: { targetTitle: `${project.key} · ${project.name}`, field: "statuses" },
  });

  return {
    statuses: next.map(toStatusDTO),
    moved,
  };
}
