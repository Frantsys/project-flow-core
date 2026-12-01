import "server-only";
import type { z } from "zod";
import dbConnect from "@/lib/db";
import { ApiToken } from "../db/models";
import { fail } from "../lib/errors";
import { requirePermission } from "./permission.service";
import { newApiToken } from "../lib/api-token";
import type { createApiTokenSchema, revokeApiTokenSchema } from "../schemas";

/** Cria um token de leitura da API para o workspace. O valor só aparece nesta resposta. */
export async function createApiToken(userId: string, input: z.output<typeof createApiTokenSchema>) {
  const { workspaceId, name } = input;
  await requirePermission(workspaceId, userId, "workspace.update");
  await dbConnect();
  if ((await ApiToken.countDocuments({ workspaceId })) >= 10)
    fail("Este workspace já tem 10 tokens. Revogue um antes.");
  const { token, tokenHash, prefix } = newApiToken();
  await ApiToken.create({ workspaceId, name, tokenHash, prefix, createdBy: userId });
  return { token };
}

export async function revokeApiToken(userId: string, input: z.output<typeof revokeApiTokenSchema>) {
  const { workspaceId, tokenId } = input;
  await requirePermission(workspaceId, userId, "workspace.update");
  await dbConnect();
  const result = await ApiToken.deleteOne({ _id: tokenId, workspaceId });
  if (result.deletedCount === 0) fail("Token não encontrado.");
  return { id: tokenId };
}
