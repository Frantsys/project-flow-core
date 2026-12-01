"use server";

import { revalidatePath } from "next/cache";
import { createAction } from "../lib/action";
import { createWorkspaceSchema, deleteWorkspaceSchema, updateWorkspaceSchema } from "../schemas";
import { createWorkspace, deleteWorkspace, updateWorkspace } from "../services/workspace.service";

// nome e lista de workspaces aparecem em todo o app (barra lateral, /workspaces, cabeçalhos)
const revalidateAll = () => revalidatePath("/", "layout");

export const createWorkspaceAction = createAction({
  name: "workspace.create",
  schema: createWorkspaceSchema,
  handler: async (input, { userId }) => {
    const result = await createWorkspace(userId, input);
    revalidateAll();
    return result;
  },
});

export const updateWorkspaceAction = createAction({
  name: "workspace.update",
  schema: updateWorkspaceSchema,
  handler: async (input, { userId }) => {
    const result = await updateWorkspace(userId, input);
    revalidateAll();
    return result;
  },
});

export const deleteWorkspaceAction = createAction({
  name: "workspace.delete",
  schema: deleteWorkspaceSchema,
  handler: async ({ workspaceId }, { userId }) => {
    const result = await deleteWorkspace(userId, workspaceId);
    revalidateAll();
    return result;
  },
});
