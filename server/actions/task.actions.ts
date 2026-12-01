"use server";

import { createAction } from "../lib/action";
import { fail } from "../lib/errors";
import { revalidateProjectPages } from "../lib/revalidate";
import { createTask, deleteTask, moveTask, updateTask } from "../services/task.service";
import { addAiSubtasks, addSubtask, deleteSubtask, toggleSubtask } from "../services/subtask.service";
import { addComment, deleteComment, editComment } from "../services/comment.service";
import { suggestSubtasks, summarizeTask } from "../services/task-ai.service";
import {
  addCommentSchema,
  addSubtaskSchema,
  aiSubtasksSchema,
  editCommentSchema,
  commentRefSchema,
  createTaskSchema,
  subtaskRefSchema,
  taskIdSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
  moveTaskSchema,
} from "../schemas";

/** Roda o service e revalida as telas do projeto: o padrão de toda action de escrita daqui. */
const andRevalidate = async <T>(result: Promise<T>) => {
  const data = await result;
  revalidateProjectPages();
  return data;
};

export const createTaskAction = createAction({
  name: "task.create",
  schema: createTaskSchema,
  handler: (input, { userId }) => andRevalidate(createTask(userId, input)),
});

export const updateTaskAction = createAction({
  name: "task.update",
  schema: updateTaskSchema,
  handler: async (input, { userId }) => {
    const { id, changed } = await updateTask(userId, input);
    if (changed) revalidateProjectPages();
    return { id };
  },
});

/** Move a tarefa para outra coluna do quadro (atalho de updateTaskAction só com o status). */
export const updateTaskStatusAction = createAction({
  name: "task.updateStatus",
  schema: updateTaskStatusSchema,
  handler: async ({ taskId, statusId }) => {
    const result = await updateTaskAction({ taskId, statusId });
    if (!result.success) fail(result.error, result.fieldErrors);
    return { id: taskId, statusId };
  },
});

export const moveTaskAction = createAction({
  name: "task.move",
  schema: moveTaskSchema,
  handler: (input, { userId }) => andRevalidate(moveTask(userId, input)),
});

export const deleteTaskAction = createAction({
  name: "task.delete",
  schema: taskIdSchema,
  handler: ({ taskId }, { userId }) => andRevalidate(deleteTask(userId, taskId)),
});

export const summarizeTaskAction = createAction({
  name: "task.aiSummary",
  schema: taskIdSchema,
  handler: ({ taskId }, { userId }) => andRevalidate(summarizeTask(userId, taskId)),
});

export const suggestSubtasksAction = createAction({
  name: "task.aiSubtasks",
  schema: taskIdSchema,
  handler: ({ taskId }, { userId }) => suggestSubtasks(userId, taskId),
});

export const addAiSubtasksAction = createAction({
  name: "task.addAiSubtasks",
  schema: aiSubtasksSchema,
  handler: ({ taskId, titles }, { userId }) => andRevalidate(addAiSubtasks(userId, taskId, titles)),
});

export const addSubtaskAction = createAction({
  name: "task.addSubtask",
  schema: addSubtaskSchema,
  handler: ({ taskId, title }, { userId }) => andRevalidate(addSubtask(userId, taskId, title)),
});

export const toggleSubtaskAction = createAction({
  name: "task.toggleSubtask",
  schema: subtaskRefSchema,
  handler: ({ taskId, subtaskId }, { userId }) => andRevalidate(toggleSubtask(userId, taskId, subtaskId)),
});

export const deleteSubtaskAction = createAction({
  name: "task.deleteSubtask",
  schema: subtaskRefSchema,
  handler: ({ taskId, subtaskId }, { userId }) => andRevalidate(deleteSubtask(userId, taskId, subtaskId)),
});

export const addCommentAction = createAction({
  name: "task.addComment",
  schema: addCommentSchema,
  handler: ({ taskId, content }, { userId }) => andRevalidate(addComment(userId, taskId, content)),
});

export const editCommentAction = createAction({
  name: "task.editComment",
  schema: editCommentSchema,
  handler: ({ taskId, commentId, content }, { userId }) =>
    andRevalidate(editComment(userId, taskId, commentId, content)),
});

export const deleteCommentAction = createAction({
  name: "task.deleteComment",
  schema: commentRefSchema,
  handler: ({ taskId, commentId }, { userId }) => andRevalidate(deleteComment(userId, taskId, commentId)),
});
