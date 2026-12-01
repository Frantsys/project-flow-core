import "server-only";
import type { z } from "zod";
import { Types } from "mongoose";
import dbConnect from "@/lib/db";
import { Project, Sprint, Task } from "../db/models";
import { fail } from "../lib/errors";
import { requirePermission } from "./permission.service";
import { recordHistory } from "./history.service";
import type {
  createSprintSchema,
  updateSprintSchema,
  sprintIdSchema,
  completeSprintSchema,
} from "../schemas";
import { inTransaction } from "../lib/transaction";

interface ProjectLean {
  _id: Types.ObjectId;
  workspaceId: Types.ObjectId;
  statuses: { _id: Types.ObjectId; category: string }[];
}

interface SprintLean {
  _id: Types.ObjectId;
  projectId: Types.ObjectId;
  name: string;
  status: "PLANNED" | "ACTIVE" | "COMPLETED";
  startDate?: Date | null;
  endDate?: Date | null;
}

const toDate = (d?: string | null) => (d ? new Date(`${d}T00:00:00.000Z`) : null);

/** Planejar, iniciar e concluir sprints é decisão de dono ou admin. */
async function loadProject(projectId: Types.ObjectId | string, userId: string) {
  await dbConnect();
  const project = await Project.findById(projectId).select("workspaceId statuses").lean<ProjectLean>();
  if (!project) fail("Projeto não encontrado.");
  const role = await requirePermission(project.workspaceId.toString(), userId, "sprint.manage");

  const history = (
    action: "CREATE" | "MODIFY" | "DELETE",
    sprint: { _id: Types.ObjectId; name: string },
    change?: { oldValue: string; newValue: string }
  ) =>
    recordHistory({
      workspaceId: project.workspaceId,
      projectId: project._id,
      userId,
      actorRole: role,
      action,
      targetType: "SPRINT",
      targetId: sprint._id,
      details: change
        ? { targetTitle: sprint.name, field: "status", ...change }
        : { targetTitle: sprint.name },
    });

  return { project, history };
}

async function loadSprint(sprintId: string, userId: string) {
  await dbConnect();
  const sprint = await Sprint.findById(sprintId).lean<SprintLean>();
  if (!sprint) fail("Sprint não encontrada.");
  return { sprint, ...(await loadProject(sprint.projectId, userId)) };
}

export async function createSprint(userId: string, input: z.output<typeof createSprintSchema>) {
  const { projectId, name, goal, startDate, endDate } = input;
  const { history } = await loadProject(projectId, userId);

  const sprint = await Sprint.create({
    projectId,
    name,
    goal: goal ?? "",
    startDate: toDate(startDate),
    endDate: toDate(endDate),
    status: "PLANNED",
  });
  await history("CREATE", sprint);

  return { id: sprint._id.toString() };
}

/** Edita nome, meta e datas. Sprint concluída fica como terminou (é o registro do que aconteceu). */
export async function updateSprint(userId: string, input: z.output<typeof updateSprintSchema>) {
  const { sprintId, name, goal, startDate, endDate } = input;
  const { sprint, history } = await loadSprint(sprintId, userId);
  if (sprint.status === "COMPLETED") fail("Sprint concluída não pode ser editada.");

  await Sprint.updateOne(
    { _id: sprint._id },
    { $set: { name, goal: goal ?? "", startDate: toDate(startDate), endDate: toDate(endDate) } }
  );
  await history("MODIFY", { _id: sprint._id, name });

  return { id: sprintId };
}

/** Inicia uma sprint planejada. Só uma sprint pode estar ativa por projeto. */
export async function startSprint(userId: string, input: z.output<typeof sprintIdSchema>) {
  const { sprintId } = input;
  const { sprint, history } = await loadSprint(sprintId, userId);
  if (sprint.status !== "PLANNED") fail("Só uma sprint planejada pode ser iniciada.");

  const active = await Sprint.exists({ projectId: sprint.projectId, status: "ACTIVE" });
  if (active) fail("Já existe uma sprint ativa. Conclua ela antes de iniciar outra.");

  await Sprint.updateOne(
    { _id: sprint._id },
    { $set: { status: "ACTIVE", startDate: sprint.startDate ?? new Date() } }
  );
  await history("MODIFY", sprint, { oldValue: "PLANNED", newValue: "ACTIVE" });

  return { id: sprintId };
}

/**
 * Conclui a sprint ativa. Tarefas fora dos status da categoria "Concluído"
 * vão para outra sprint planejada ou de volta ao backlog, na mesma transação que fecha a sprint.
 */
export async function completeSprint(userId: string, input: z.output<typeof completeSprintSchema>) {
  const { sprintId, moveToSprintId } = input;
  const { sprint, project, history } = await loadSprint(sprintId, userId);
  if (sprint.status !== "ACTIVE") fail("Só a sprint ativa pode ser concluída.");

  if (moveToSprintId) {
    const target = await Sprint.exists({
      _id: moveToSprintId,
      projectId: sprint.projectId,
      status: "PLANNED",
    });
    if (!target) fail("Escolha uma sprint planejada deste projeto.");
  }

  const doneIds = project.statuses.filter((s) => s.category === "DONE").map((s) => s._id);
  let moved = 0;
  await inTransaction(async (session) => {
    const result = await Task.updateMany(
      { sprintId: sprint._id, statusId: { $nin: doneIds } },
      { $set: { sprintId: moveToSprintId ?? null } },
      { session }
    );
    moved = result.modifiedCount;
    await Sprint.updateOne(
      { _id: sprint._id },
      { $set: { status: "COMPLETED", endDate: sprint.endDate ?? new Date() } },
      { session }
    );
  });

  await history("MODIFY", sprint, { oldValue: "ACTIVE", newValue: "COMPLETED" });

  return { moved };
}

/** Exclui uma sprint que ainda não começou; as tarefas dela voltam para o backlog. */
export async function deleteSprint(userId: string, input: z.output<typeof sprintIdSchema>) {
  const { sprintId } = input;
  const { sprint, history } = await loadSprint(sprintId, userId);
  if (sprint.status !== "PLANNED") fail("Só sprints planejadas podem ser excluídas.");

  await Task.updateMany({ sprintId: sprint._id }, { $set: { sprintId: null } });
  await Sprint.deleteOne({ _id: sprint._id });
  await history("DELETE", sprint);

  return { id: sprintId };
}
