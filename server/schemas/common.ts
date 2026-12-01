import { z } from "zod";

export const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const nullableObjectId = z.string().regex(objectIdRegex, "ID inválido.").nullable();

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.");

/** Actions sem entrada (leituras do usuário logado, "sair de todas as sessões"). */
export const emptySchema = z.object({});

export const objectId = z.string().regex(objectIdRegex, "ID inválido.");
