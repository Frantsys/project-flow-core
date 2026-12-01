"use server";

import { createAction } from "../lib/action";
import { revalidateProjectPages } from "../lib/revalidate";
import { saveView, deleteView } from "../services/view.service";
import { saveViewSchema, viewIdSchema } from "../schemas";

export const saveViewAction = createAction({
  name: "view.save",
  schema: saveViewSchema,
  handler: async (input, { userId }) => {
    const result = await saveView(userId, input);
    revalidateProjectPages();
    return result;
  },
});

export const deleteViewAction = createAction({
  name: "view.delete",
  schema: viewIdSchema,
  handler: async (input, { userId }) => {
    const result = await deleteView(userId, input);
    revalidateProjectPages();
    return result;
  },
});
