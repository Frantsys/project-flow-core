import { z } from "zod";
import { objectIdRegex, objectId } from "./common";

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "O nome do workspace deve ter pelo menos 3 caracteres.")
    .max(50, "O nome deve ter no máximo 50 caracteres."),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;

export const updateWorkspaceSchema = z.object({
  workspaceId: z.string().nonempty().regex(objectIdRegex, "ID de workspace inválido."),
  name: z
    .string()
    .trim()
    .min(3, "O nome do workspace deve ter pelo menos 3 caracteres.")
    .max(50, "O nome deve ter no máximo 50 caracteres."),
});

export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;

export const deleteWorkspaceSchema = z.object({
  workspaceId: z.string().nonempty().regex(objectIdRegex, "ID inválido."),
});

export type DeleteWorkspaceInput = z.infer<typeof deleteWorkspaceSchema>;

export const inviteMemberSchema = z.object({
  workspaceId: z.string().regex(objectIdRegex, "ID de workspace inválido."),
  email: z.email("Informe um e-mail válido.").trim().toLowerCase(),
  role: z.enum(["ADMIN", "MEMBER"]),
});

export const memberRefSchema = z.object({
  workspaceId: z.string().regex(objectIdRegex, "ID de workspace inválido."),
  userId: z.string().regex(objectIdRegex, "ID de usuário inválido."),
});

export const updateMemberRoleSchema = memberRefSchema.extend({
  role: z.enum(["ADMIN", "MEMBER"]),
});

export const invitationRefSchema = z.object({
  workspaceId: z.string().regex(objectIdRegex, "ID de workspace inválido."),
  invitationId: z.string().regex(objectIdRegex, "ID de convite inválido."),
});

export const acceptInvitationSchema = z.object({ token: z.string().min(1, "Convite inválido.") });

export const createApiTokenSchema = z.object({
  workspaceId: objectId,
  name: z.string().trim().min(2, "Dê um nome ao token.").max(60, "Use no máximo 60 caracteres."),
});

export const revokeApiTokenSchema = z.object({ workspaceId: objectId, tokenId: objectId });
