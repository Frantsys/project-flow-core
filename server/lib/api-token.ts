import "server-only";
import { randomBytes } from "node:crypto";
import { hashToken } from "./auth-tokens";

/** Token novo: "pf_" + 32 bytes aleatórios. O valor em claro só existe na resposta da criação. */
export function newApiToken() {
  const token = `pf_${randomBytes(32).toString("base64url")}`;
  return { token, tokenHash: hashToken(token), prefix: token.slice(0, 10) };
}
