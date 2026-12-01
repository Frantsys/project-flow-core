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
