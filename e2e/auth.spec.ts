import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

/**
 * Regressão: com um ?error= de uma tentativa anterior na URL, o NextAuth devolvia essa URL no login
 * certo, o cliente lia o error dela e o formulário dizia "senha incorreta" com a sessão já aberta.
 */
test("entra e vai para a página pedida, mesmo com erro antigo na URL", async ({ page }) => {
  const user = await signUp(page, "Pessoa Login");
  // sai pela API do NextAuth (o mesmo que o botão Sair faz)
  await page.evaluate(async () => {
    const { csrfToken } = await fetch("/api/auth/csrf").then((r) => r.json());
    await fetch("/api/auth/signout", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ csrfToken, json: "true" }),
    });
  });

  // página protegida → login, com um erro de uma tentativa anterior na URL
  await page.goto("/workspaces");
  await expect(page).toHaveURL(/\/auth\/login\?callbackUrl=%2Fworkspaces/);
  await page.goto("/auth/login?callbackUrl=%2Fworkspaces&error=CredentialsSignin");
  await expect(page.getByText("E-mail ou senha incorretos")).toBeVisible();

  await page.getByLabel("E-mail").fill(user.email);
  await page.getByLabel("Senha", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/workspaces$/);
  await expect(page.getByRole("heading", { name: "Seus workspaces" })).toBeVisible();
});
