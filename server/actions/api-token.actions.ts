"use server";

import { revalidatePath } from "next/cache";
import { createAction } from "../lib/action";
import { createApiToken, revokeApiToken } from "../services/api-token.service";
import { createApiTokenSchema, revokeApiTokenSchema } from "../schemas";

export const createApiTokenAction = createAction({
  name: "apiToken.create",
  schema: createApiTokenSchema,
  handler: async (input, { userId }) => {
    const result = await createApiToken(userId, input);
    revalidatePath("/w/[workspaceSlug]/settings", "page");
    return result;
  },
});

export const revokeApiTokenAction = createAction({
  name: "apiToken.revoke",
  schema: revokeApiTokenSchema,
  handler: async (input, { userId }) => {
    const result = await revokeApiToken(userId, input);
    revalidatePath("/w/[workspaceSlug]/settings", "page");
    return result;
  },
});
