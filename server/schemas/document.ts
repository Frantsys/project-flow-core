import { z } from "zod";
import { objectIdRegex } from "./common";

export const createDocumentSchema = z.object({
  workspaceId: z.string().regex(objectIdRegex, "ID de workspace inválido."),
  parentId: z.string().regex(objectIdRegex, "ID inválido.").nullable().optional(),
  projectId: z.string().regex(objectIdRegex, "ID inválido.").nullable().optional(),
  title: z.string().trim().max(150).optional(),
});

export const updateDocumentSchema = z.object({
  documentId: z.string().regex(objectIdRegex, "ID de documento inválido."),
  title: z
    .string()
    .trim()
    .min(1, "Dê um título ao documento.")
    .max(150, "O título deve ter no máximo 150 caracteres."),
  content: z.string().max(200000, "O documento passou do tamanho máximo."),
  // updatedAt da versão que a pessoa abriu: se mudou desde então, alguém salvou no meio
  baseUpdatedAt: z.iso.datetime(),
});

export const documentIdSchema = z.object({
  documentId: z.string().regex(objectIdRegex, "ID de documento inválido."),
});

/** Limite por arquivo: a Vercel aceita até 4,5 MB no corpo da requisição. */
export const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_DOCUMENT = 20;

const fileSchema = z
  .instanceof(File, { message: "Escolha um arquivo." })
  .refine((f) => f.size > 0, "O arquivo está vazio.")
  .refine((f) => f.size <= MAX_ATTACHMENT_BYTES, "O arquivo passa de 4 MB.")
  .refine((f) => f.name.trim().length > 0 && f.name.length <= 200, "Nome de arquivo inválido.");

export const uploadAttachmentSchema = z.object({
  documentId: z.string().regex(objectIdRegex, "ID de documento inválido."),
  file: fileSchema,
});

/** Arquivo enviado como documento próprio na árvore (no workspace, num projeto ou sob outro documento). */
export const uploadFileDocumentSchema = createDocumentSchema
  .omit({ title: true })
  .extend({ file: fileSchema });

export const attachmentRefSchema = z.object({
  documentId: z.string().regex(objectIdRegex, "ID de documento inválido."),
  attachmentId: z.string().regex(objectIdRegex, "ID de anexo inválido."),
});
