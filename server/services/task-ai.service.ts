import "server-only";
import { Types } from "mongoose";
import { Comment, Task } from "../db/models";
import { summarizeTask as summarize, suggestSubtasks as suggest } from "../lib/ai";
import { enforceRateLimit } from "../lib/rate-limit";
import { loadTask, type LoadedTask } from "./task.service";

const AI_DAILY_LIMIT = 50;

/** Monta o contexto da tarefa para a IA: descrição, subtarefas e os últimos comentários. */
async function aiContext(task: LoadedTask["task"]) {
  const comments = await Comment.find({ taskId: task._id })
    .sort({ createdAt: -1 })
    .limit(30)
    .populate<{ authorId: { username: string } | null }>("authorId", "username")
    .lean();
  return {
    code: task.code,
    title: task.title,
    description: task.description ?? "",
    subtasks: task.subtasks.map((s) => ({ title: s.title, isCompleted: s.isCompleted })),
    comments: comments
      .reverse()
      .map((c) => ({ author: c.authorId?.username ?? "Alguém", content: c.content })),
  };
}

/** Limite de uso da IA por workspace e por dia (custo e abuso). */
const enforceAiLimit = (workspaceId: Types.ObjectId) =>
  enforceRateLimit(`ai:${workspaceId.toString()}`, AI_DAILY_LIMIT, 24 * 3_600_000);

/** Resume a tarefa com a IA e grava em aiSummary, que todo o time vê. */
export async function summarizeTask(userId: string, taskId: string) {
  const { task, project } = await loadTask(taskId, userId);
  await enforceAiLimit(project.workspaceId);
  const summary = await summarize(await aiContext(task));
  await Task.updateOne({ _id: task._id }, { $set: { aiSummary: summary } });
  return { summary };
}

/** Sugere subtarefas; nada é gravado até a pessoa escolher quais quer. */
export async function suggestSubtasks(userId: string, taskId: string) {
  const { task, project } = await loadTask(taskId, userId);
  await enforceAiLimit(project.workspaceId);
  return { subtasks: await suggest(await aiContext(task)) };
}
