"use server";

import { revalidatePath } from "next/cache";
import { createAction } from "../lib/action";
import {
  createProject,
  updateProject,
  deleteProject,
  updateProjectStatuses,
} from "../services/project.service";
import {
  createProjectSchema,
  deleteProjectSchema,
  updateProjectSchema,
  updateProjectStatusesSchema,
} from "../schemas";

export const createProjectAction = createAction({
  name: "project.create",
  schema: createProjectSchema,
  handler: async (input, { userId }) => {
    const result = await createProject(userId, input);
    revalidatePath("/", "layout");
    return result;
  },
});

export const updateProjectAction = createAction({
  name: "project.update",
  schema: updateProjectSchema,
  handler: async (input, { userId }) => {
    const result = await updateProject(userId, input);
    revalidatePath("/", "layout");
    return result;
  },
});

export const deleteProjectAction = createAction({
  name: "project.delete",
  schema: deleteProjectSchema,
  handler: async (input, { userId }) => {
    const result = await deleteProject(userId, input);
    revalidatePath("/", "layout");
    return result;
  },
});

export const updateProjectStatusesAction = createAction({
  name: "project.updateStatuses",
  schema: updateProjectStatusesSchema,
  handler: async (input, { userId }) => {
    const result = await updateProjectStatuses(userId, input);
    revalidatePath("/w/[workspaceSlug]/projects/[projectKey]", "layout");
    return result;
  },
});
