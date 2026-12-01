"use server";

import { revalidatePath } from "next/cache";
import { createAction } from "../lib/action";
import { restoreTrashItem } from "../services/trash.service";
import { trashItemIdSchema } from "../schemas";

export const restoreTrashItemAction = createAction({
  name: "trash.restore",
  schema: trashItemIdSchema,
  handler: async (input, { userId }) => {
    const result = await restoreTrashItem(userId, input);
    revalidatePath("/w/[workspaceSlug]", "layout");
    return result;
  },
});
