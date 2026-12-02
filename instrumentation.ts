import type { Instrumentation } from "next";

export async function register() {
  // no build não há servidor nem segredos de produção: confere só ao subir de verdade
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { checkEnv } = await import("./lib/env");
  const problems = checkEnv();
  if (problems.length > 0) {
    throw new Error(`Variáveis de ambiente com problema:\n- ${problems.join("\n- ")}\nVeja .env.example.`);
  }
}

/** Erros do servidor (páginas, server actions, rotas) num formato que dá para buscar nos logs. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const { logError } = await import("./server/lib/log");
  logError("request", error, {
    method: request.method,
    path: request.path,
    routePath: context.routePath,
    routeType: context.routeType,
  });
};
