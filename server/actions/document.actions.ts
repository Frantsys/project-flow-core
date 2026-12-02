"use server";

import { revalidatePath } from "next/cache";
import { createAction } from "../lib/action";
import {
  createDocument,
  createFileDocument,
  updateDocument,
  deleteDocument,
} from "../services/document.service";
import { deleteAttachment, uploadAttachment } from "../services/attachment.service";
import {
  attachmentRefSchema,
  createDocumentSchema,
  documentIdSchema,
  updateDocumentSchema,
  uploadAttachmentSchema,
  uploadFileDocumentSchema,
} from "../schemas";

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

/** Envia um arquivo (até 4 MB) como documento próprio. O cliente manda { workspaceId, projectId?, parentId?, file }. */
export const uploadFileDocumentAction = createAction({
  name: "document.uploadFile",
  schema: uploadFileDocumentSchema,
  handler: async (input, { userId }) => {
    const result = await createFileDocument(userId, input);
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

/** Anexa um arquivo (até 4 MB) ao documento. O cliente manda { documentId, file }. */
export const uploadAttachmentAction = createAction({
  name: "document.uploadAttachment",
  schema: uploadAttachmentSchema,
  handler: async (input, { userId }) => {
    const result = await uploadAttachment(userId, input);
    revalidateDocs();
    return result;
  },
});

export const deleteAttachmentAction = createAction({
  name: "document.deleteAttachment",
  schema: attachmentRefSchema,
  handler: async (input, { userId }) => {
    const result = await deleteAttachment(userId, input);
    revalidateDocs();
    return result;
  },
});
