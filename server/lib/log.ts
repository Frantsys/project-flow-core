/**
 * Log de erro em uma linha JSON: a Vercel indexa os campos (busca por `scope`, `digest`…),
 * coisa que um console.error com vários argumentos não permite.
 */
export function logError(scope: string, error: unknown, extra: Record<string, unknown> = {}) {
  const err = error instanceof Error ? error : new Error(String(error));
  const digest = typeof error === "object" && error && "digest" in error ? String(error.digest) : undefined;
  console.error(
    JSON.stringify({
      level: "error",
      scope,
      message: err.message,
      ...(digest && { digest }),
      ...extra,
      stack: err.stack?.split("\n").slice(0, 8).join("\n"),
      time: new Date().toISOString(),
    })
  );
}
