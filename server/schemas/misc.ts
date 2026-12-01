import { z } from "zod";
import { objectIdRegex, objectId } from "./common";

export const trashItemIdSchema = z.object({
  trashId: z.string().regex(objectIdRegex, "Item inválido."),
});

export const saveViewSchema = z.object({
  projectId: z.string().regex(objectIdRegex, "ID de projeto inválido."),
  name: z.string().trim().min(1, "Dê um nome à visão.").max(40, "Use no máximo 40 caracteres."),
  query: z.string().max(500),
});

export const viewIdSchema = z.object({
  viewId: z.string().regex(objectIdRegex, "Visão inválida."),
});

export const markNotificationsReadSchema = z.object({
  ids: z.array(objectId).max(100).default([]),
});

export const searchSchema = z.object({ q: z.string().max(100) });

export const buddySchema = z.object({
  pathname: z.string().max(300),
  // só as últimas mensagens vão para a IA: a conversa não cresce sem limite
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(4000) }))
    .min(1)
    .max(20)
    .refine((m) => m.at(-1)?.role === "user", "A última mensagem deve ser sua."),
});
