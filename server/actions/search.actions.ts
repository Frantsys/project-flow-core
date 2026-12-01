"use server";

import { createAction } from "../lib/action";
import { searchSchema } from "../schemas";
import { searchEverything } from "../services/search.service";

export const searchAction = createAction({
  name: "search",
  schema: searchSchema,
  handler: async ({ q }, { userId }) => searchEverything(userId, q),
});
