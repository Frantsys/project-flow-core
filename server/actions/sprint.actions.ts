"use server";

import { createAction } from "../lib/action";
import { revalidateProjectPages } from "../lib/revalidate";
import {
  createSprint,
  updateSprint,
  startSprint,
  completeSprint,
  deleteSprint,
} from "../services/sprint.service";
import { completeSprintSchema, createSprintSchema, sprintIdSchema, updateSprintSchema } from "../schemas";

export const createSprintAction = createAction({
  name: "sprint.create",
  schema: createSprintSchema,
  handler: async (input, { userId }) => {
    const result = await createSprint(userId, input);
    revalidateProjectPages();
    return result;
  },
});

export const updateSprintAction = createAction({
  name: "sprint.update",
  schema: updateSprintSchema,
  handler: async (input, { userId }) => {
    const result = await updateSprint(userId, input);
    revalidateProjectPages();
    return result;
  },
});

export const startSprintAction = createAction({
  name: "sprint.start",
  schema: sprintIdSchema,
  handler: async (input, { userId }) => {
    const result = await startSprint(userId, input);
    revalidateProjectPages();
    return result;
  },
});

export const completeSprintAction = createAction({
  name: "sprint.complete",
  schema: completeSprintSchema,
  handler: async (input, { userId }) => {
    const result = await completeSprint(userId, input);
    revalidateProjectPages();
    return result;
  },
});

export const deleteSprintAction = createAction({
  name: "sprint.delete",
  schema: sprintIdSchema,
  handler: async (input, { userId }) => {
    const result = await deleteSprint(userId, input);
    revalidateProjectPages();
    return result;
  },
});
