/**
 * Confere as variáveis de ambiente ao subir o servidor (instrumentation.ts): uma variável
 * esquecida derruba o deploy com a lista do que falta, em vez de quebrar no meio de um login.
 * Devolve os problemas; lista vazia = tudo certo.
 */
export function checkEnv(env: Record<string, string | undefined> = process.env): string[] {
  const problems: string[] = [];
  const has = (name: string) => !!env[name]?.trim();

  if (!/^mongodb(\+srv)?:\/\//.test(env.MONGODB_URI ?? "")) problems.push("MONGODB_URI ausente ou inválida");
  if (!has("NEXTAUTH_SECRET")) problems.push("NEXTAUTH_SECRET ausente");

  for (const [a, b] of [
    ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
    ["GITHUB_ID", "GITHUB_SECRET"],
  ] as const) {
    if (has(a) !== has(b)) problems.push(`${a} e ${b} vão juntas: falta uma das duas`);
  }

  // na Vercel, só a produção de verdade (previews também rodam com NODE_ENV=production)
  const isProduction = env.VERCEL_ENV ? env.VERCEL_ENV === "production" : env.NODE_ENV === "production";
  if (isProduction && !has("RESEND_API_KEY") && env.EMAIL_LOG !== "1") {
    problems.push("RESEND_API_KEY ausente (obrigatória em produção para confirmação de e-mail e convites)");
  }
  if (has("CRON_SECRET") && env.CRON_SECRET!.length < 16)
    problems.push("CRON_SECRET curta demais (mínimo 16)");
  if (has("DEMO_USER_EMAIL") && !env.DEMO_USER_EMAIL!.endsWith("@demo.projectflow.dev")) {
    problems.push("DEMO_USER_EMAIL precisa ser do domínio @demo.projectflow.dev");
  }
  return problems;
}
