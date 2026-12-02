import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Falhas sérias de acessibilidade na página atual (ignora avisos menores). */
export async function expectAccessible(page: Page, label: string) {
  // no meio de uma entrada animada o texto ainda está transparente e o contraste sai errado:
  // espera as animações com fim (o brilho infinito do esqueleto não conta)
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity)
  );
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(
    serious.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`),
    `acessibilidade em ${label}`
  ).toEqual([]);
}

let ip = 0;
/**
 * Um IP de teste por pessoa (o servidor lê x-forwarded-for): o limite de 5 cadastros por hora por
 * IP continua valendo, e a suíte inteira não esbarra nele.
 */
export const ownIp = (page: Page) =>
  page.setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${(++ip % 250) + 1}` });

/** Pessoa nova, cadastrada pela tela de cadastro (cai em /workspaces já logada). */
export async function signUp(page: Page, name: string) {
  await ownIp(page);
  const user = {
    name,
    email: `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@teste.dev`,
    password: "senha-e2e-123",
  };
  await page.goto("/auth/signup");
  await page.getByLabel("Nome", { exact: true }).fill(user.name);
  await page.getByLabel("E-mail").fill(user.email);
  await page.getByLabel("Senha", { exact: true }).fill(user.password);
  await page.getByLabel("Confirmar senha").fill(user.password);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/workspaces$/);
  return user;
}

export async function createWorkspace(page: Page, name: string) {
  await page.getByRole("button", { name: "Novo workspace" }).click();
  await page.getByRole("dialog").getByLabel("Nome").fill(name);
  await page.getByRole("button", { name: "Criar workspace" }).click();
  await expect(page).toHaveURL(/\/w\/[a-z0-9-]+/);
}

/** Abre o editor de um documento novo no workspace atual. */
export async function createDocument(page: Page, title: string) {
  await page.getByRole("link", { name: "Documentos" }).first().click();
  await page.getByRole("button", { name: "Novo documento" }).first().click();
  // espera o editor abrir: até lá a página anterior ainda está na tela
  await expect(page).toHaveURL(/\/docs\/[0-9a-f]{24}$/);
  await page.locator("#doc-title").fill(title);
}
