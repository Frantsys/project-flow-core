import { expect, test } from "@playwright/test";
import { createDocument, createWorkspace, expectAccessible, signUp } from "./helpers";

/** Editor de documentos: barra de formatação, anexos, inserir no texto e download protegido. */
test("documento com formatação e anexo inserido no texto", async ({ page }) => {
  await signUp(page, "Pessoa Docs");
  await createWorkspace(page, "Docs E2E");
  await createDocument(page, "Ata da reunião");
  const content = page.locator("#doc-content");

  await test.step("barra de formatação e atalho", async () => {
    await content.fill("decisões");
    await content.selectText();
    await page.getByRole("button", { name: "Negrito (Ctrl B)" }).click();
    await expect(content).toHaveValue("**decisões**");
    await content.press("End");
    await content.press("Enter");
    await content.pressSequentially("- item um");
    await content.press("Enter");
    // Enter numa lista continua a lista
    await expect(content).toHaveValue("**decisões**\n- item um\n- ");
    await expectAccessible(page, "editor de documento");
  });

  await test.step("anexo enviado aparece na lista", async () => {
    await page
      .getByRole("region", { name: /Anexos/ })
      .locator('input[type="file"]')
      .setInputFiles({ name: "orcamento.txt", mimeType: "text/plain", buffer: Buffer.from("total: 42") });
    await expect(page.getByRole("link", { name: "orcamento.txt" })).toBeVisible();
  });

  let href = "";
  await test.step("inserir no texto põe o link do anexo", async () => {
    await page.getByRole("button", { name: /Inserir no texto.*orcamento\.txt/ }).click();
    await expect(content).toHaveValue(
      /\[orcamento\.txt\]\(\/api\/documents\/[0-9a-f]{24}\/attachments\/[0-9a-f]{24}\)/
    );
    href = (await page.getByRole("link", { name: "orcamento.txt" }).getAttribute("href"))!;
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page.getByText("Salvo")).toBeVisible();
  });

  await test.step("download só com sessão, e como arquivo", async () => {
    const res = await page.request.get(href);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-disposition"]).toMatch(/^attachment/);
    expect(await res.text()).toBe("total: 42");

    const anon = await page.context().browser()!.newContext();
    const denied = await anon.request.get(new URL(href, page.url()).toString(), { maxRedirects: 0 });
    expect(denied.status()).not.toBe(200);
    await anon.close();
  });

  await test.step("visualizar mostra o link no texto", async () => {
    await page.getByRole("tab", { name: "Visualizar" }).click();
    await expect(page.getByRole("tabpanel").getByRole("link", { name: "orcamento.txt" })).toBeVisible();
  });
});

/** Arquivos como documentos próprios: enviados pela árvore, num projeto, com pré-visualização. */
test("arquivo enviado vira documento do projeto, com pré-visualização e download", async ({ page }) => {
  await signUp(page, "Pessoa Arquivos");
  await createWorkspace(page, "Arquivos E2E");
  await page.getByRole("button", { name: "Novo projeto" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nome").fill("Obra");
  await dialog.getByLabel("Chave").fill("OB");
  await dialog.getByRole("button", { name: "Criar projeto" }).click();
  await expect(page).toHaveURL(/\/projects\/OB$/);

  await page.getByRole("link", { name: "Documentos" }).first().click();
  const tree = page.getByRole("navigation", { name: "Documentos" });

  await test.step("projeto sem documentos já aceita arquivo", async () => {
    const chooser = page.waitForEvent("filechooser");
    await tree.getByRole("button", { name: "Enviar arquivo em OB · Obra" }).click();
    await (
      await chooser
    ).setFiles({
      name: "planta.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%%EOF"),
    });
    await expect(page).toHaveURL(/\/docs\/[0-9a-f]{24}$/);
    await expect(page.getByRole("heading", { name: "planta.pdf" })).toBeVisible();
    await expect(tree.getByRole("link", { name: "planta.pdf" })).toBeVisible();
  });

  await test.step("PDF aparece num quadro da própria página", async () => {
    const frame = page.locator('iframe[title="Pré-visualização de planta.pdf"]');
    await expect(frame).toBeVisible();
    const res = await page.request.get((await frame.getAttribute("src"))!);
    expect(res.headers()["x-frame-options"]).toBe("SAMEORIGIN");
    expect(res.headers()["content-security-policy"]).toContain("frame-ancestors 'self'");
    await expectAccessible(page, "documento PDF");
  });

  await test.step("Baixar salva o arquivo em vez de abrir", async () => {
    const href = await page.getByRole("link", { name: "Baixar" }).first().getAttribute("href");
    const res = await page.request.get(href!);
    expect(res.headers()["content-disposition"]).toMatch(/^attachment/);
    expect(await res.text()).toBe("%PDF-1.4\n%%EOF");
  });

  await test.step("tipo sem pré-visualização oferece o download", async () => {
    const chooser = page.waitForEvent("filechooser");
    await tree.getByRole("button", { name: "Enviar arquivo", exact: true }).click();
    await (
      await chooser
    ).setFiles({
      name: "orcamento.xlsx",
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer: Buffer.from("PK planilha"),
    });
    await expect(page.getByRole("heading", { name: "orcamento.xlsx" })).toBeVisible();
    await expect(page.getByText("Este tipo de arquivo não tem pré-visualização")).toBeVisible();
    await expect(page.getByRole("link", { name: "Baixar orcamento.xlsx" })).toBeVisible();
  });
});
