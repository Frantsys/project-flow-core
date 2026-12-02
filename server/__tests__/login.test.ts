import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { authOptions, TWO_FACTOR_REQUIRED } from "@/lib/auth";
import { User } from "@/server/db/models";
import { confirmTwoFactorAction, startTwoFactorAction } from "@/server/actions/account.actions";
import { base32Decode, currentStep, hotp } from "@/server/lib/totp";
import { actAs, createUser, expectOk } from "../../test/helpers";

type Authorize = (credentials: Record<string, string> | undefined, req: unknown) => Promise<unknown>;

/** O CredentialsProvider do NextAuth v4 guarda o id e o authorize escritos no app em `options`. */
function authorizeOf(id: string): Authorize {
  const providers = authOptions.providers as unknown as {
    id: string;
    options?: { id?: string; authorize: Authorize };
  }[];
  return providers.find((p) => (p.options?.id ?? p.id) === id)!.options!.authorize;
}

const login = authorizeOf("credentials");
let ip = 0;
// cada teste com um IP próprio, para o limite de tentativas de um não vazar para outro
const req = () => ({ headers: { "x-forwarded-for": `198.51.100.${++ip}` } });

async function userWithPassword(password = "senha-forte-1") {
  const user = await createUser("Login");
  await User.updateOne({ _id: user.id }, { passwordHash: await bcrypt.hash(password, 4) });
  return { ...user, password };
}

describe("login com e-mail e senha", () => {
  it("entra com a senha certa; erra com a mesma mensagem para senha, e-mail e conta só OAuth", async () => {
    const u = await userWithPassword();
    const r = req();
    await expect(login({ email: u.email, password: u.password }, r)).resolves.toMatchObject({ id: u.id });
    await expect(login({ email: u.email, password: "errada" }, r)).rejects.toThrow("Credenciais incorretas.");
    await expect(login({ email: "ninguem@teste.dev", password: "x" }, r)).rejects.toThrow(
      "Credenciais incorretas."
    );
    const oauth = await createUser("OAuth");
    await expect(login({ email: oauth.email, password: "x" }, r)).rejects.toThrow("Credenciais incorretas.");
  });

  it("bloqueia depois de 5 tentativas no mesmo IP e e-mail, mesmo com a senha certa", async () => {
    const u = await userWithPassword();
    const r = req();
    for (let i = 0; i < 5; i++) await login({ email: u.email, password: "errada" }, r).catch(() => {});
    await expect(login({ email: u.email, password: u.password }, r)).rejects.toThrow(/tentativas/i);
    // outro IP não fica travado
    await expect(login({ email: u.email, password: u.password }, req())).resolves.toBeTruthy();
  });

  it("com duas etapas pede o código e recusa o errado", async () => {
    const u = await userWithPassword();
    actAs(u.id);
    const raw = base32Decode(expectOk(await startTwoFactorAction({})).secret);
    expectOk(await confirmTwoFactorAction({ code: hotp(raw, currentStep()) }));

    const r = req();
    await expect(login({ email: u.email, password: u.password }, r)).rejects.toThrow(TWO_FACTOR_REQUIRED);
    await expect(login({ email: u.email, password: u.password, code: "000000" }, r)).rejects.toThrow(
      "Código de verificação incorreto."
    );
    await expect(
      login({ email: u.email, password: u.password, code: hotp(raw, currentStep() + 1) }, req())
    ).resolves.toMatchObject({ id: u.id });
  });
});

describe("demonstração", () => {
  it("só entra numa conta do domínio de demonstração", async () => {
    const demo = authorizeOf("demo");
    const real = await createUser("Real");
    process.env.DEMO_USER_EMAIL = real.email;
    await expect(demo(undefined, req())).resolves.toBeNull();

    process.env.DEMO_USER_EMAIL = "demo@demo.projectflow.dev";
    await User.create({ username: "Demo", email: "demo@demo.projectflow.dev" });
    await expect(demo(undefined, req())).resolves.toMatchObject({ email: "demo@demo.projectflow.dev" });
    delete process.env.DEMO_USER_EMAIL;
  });
});

describe("login social", () => {
  const signIn = authOptions.callbacks!.signIn!;
  const google = (email: string, verified: boolean) =>
    signIn({
      user: { id: "x", email },
      account: { provider: "google", type: "oauth", providerAccountId: "1" },
      profile: { email_verified: verified },
    } as Parameters<typeof signIn>[0]);

  it("recusa e-mail não verificado pelo provedor", async () => {
    await expect(google("alguem@teste.dev", false)).resolves.toBe("/auth/login?error=EmailNotVerified");
  });

  it("e-mail verificado entra e confirma a conta antiga com senha", async () => {
    const u = await userWithPassword();
    await User.updateOne({ _id: u.id }, { emailVerified: null });
    await expect(google(u.email, true)).resolves.toBe(true);
    expect((await User.findById(u.id).lean())?.emailVerified).toBeInstanceOf(Date);
  });
});
