import "server-only";
import { Types } from "mongoose";
import { Task } from "../db/models";
import { fail } from "../lib/errors";
import { loadTask } from "./task.service";

/** Adiciona as subtarefas sugeridas que a pessoa escolheu, marcadas como geradas pela IA. */
export async function addAiSubtasks(userId: string, taskId: string, titles: string[]) {
  const { task, history } = await loadTask(taskId, userId);
  if (task.subtasks.length + titles.length > 100) fail("A tarefa já tem subtarefas demais.");
  let order = task.subtasks.reduce((max, s) => Math.max(max, s.order), -1);
  const created = titles.map((title) => ({
    _id: new Types.ObjectId(),
    title,
    order: ++order,
    isCompleted: false,
    generatedByAi: true,
  }));
  await Task.updateOne({ _id: task._id }, { $push: { subtasks: { $each: created } } });
  await Promise.all(
    created.map((s) => history("CREATE", "SUBTASK", { field: "subtask", newValue: s.title }, s._id))
  );
  return { added: created.length };
}

export async function addSubtask(userId: string, taskId: string, title: string) {
  const { task, history } = await loadTask(taskId, userId);

  const subtaskId = new Types.ObjectId();
  const order = task.subtasks.reduce((max, s) => Math.max(max, s.order), -1) + 1;
  await Task.updateOne(
    { _id: task._id },
    { $push: { subtasks: { _id: subtaskId, title, order, isCompleted: false, generatedByAi: false } } }
  );
  await history("CREATE", "SUBTASK", { field: "subtask", newValue: title }, subtaskId);

  return { id: subtaskId.toString() };
}

export async function toggleSubtask(userId: string, taskId: string, subtaskId: string) {
  const { task, history } = await loadTask(taskId, userId);

  const subtask = task.subtasks.find((s) => s._id.toString() === subtaskId);
  if (!subtask) fail("Subtarefa não encontrada.");

  const isCompleted = !subtask.isCompleted;
  await Task.updateOne(
    { _id: task._id, "subtasks._id": subtask._id },
    { $set: { "subtasks.$.isCompleted": isCompleted } }
  );
  await history(
    "MODIFY",
    "SUBTASK",
    { field: "subtask", oldValue: subtask.title, newValue: isCompleted ? "concluída" : "reaberta" },
    subtask._id
  );

  return { isCompleted };
}

export async function deleteSubtask(userId: string, taskId: string, subtaskId: string) {
  const { task, history } = await loadTask(taskId, userId);

  const subtask = task.subtasks.find((s) => s._id.toString() === subtaskId);
  if (!subtask) fail("Subtarefa não encontrada.");

  await Task.updateOne({ _id: task._id }, { $pull: { subtasks: { _id: subtask._id } } });
  await history("DELETE", "SUBTASK", { field: "subtask", oldValue: subtask.title }, subtask._id);

  return { id: subtaskId };
}
