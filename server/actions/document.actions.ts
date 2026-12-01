"use server";

import { revalidatePath } from "next/cache";
import { createAction } from "../lib/action";
import { createDocument, updateDocument, deleteDocument } from "../services/document.service";
import { createDocumentSchema, documentIdSchema, updateDocumentSchema } from "../schemas";

function revalidateDocs() {
  revalidatePath("/w/[workspaceSlug]/docs", "layout");
}

export const createDocumentAction = createAction({
  name: "document.create",
  schema: createDocumentSchema,
  handler: async (input, { userId }) => {
    const result = await createDocument(userId, input);
    revalidateDocs();
    return result;
  },
});

export const updateDocumentAction = createAction({
  name: "document.update",
  schema: updateDocumentSchema,
  handler: async (input, { userId }) => {
    const result = await updateDocument(userId, input);
    revalidateDocs();
    return result;
  },
});

export const deleteDocumentAction = createAction({
  name: "document.delete",
  schema: documentIdSchema,
  handler: async (input, { userId }) => {
    const result = await deleteDocument(userId, input);
    revalidateDocs();
    return result;
  },
});
