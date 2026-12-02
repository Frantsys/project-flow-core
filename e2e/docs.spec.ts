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

/** Visualização interativa: sumário, checklist que salva e duplo clique que abre a escrita no ponto. */
test("visualização com sumário, checklist marcável e duplo clique para editar", async ({ page }) => {
  await signUp(page, "Pessoa Leitura");
  await createWorkspace(page, "Leitura E2E");
  await createDocument(page, "Plano");
  const content = page.locator("#doc-content");
  await content.fill(
    "# Visão geral\n\nTexto do plano.\n\n## Tarefas\n\n- [ ] Revisar contrato\n\n## Decisões\n\nUsar o fornecedor B."
  );
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByText("Salvo")).toBeVisible();
  await page.getByRole("tab", { name: "Visualizar" }).click();

  await test.step("sumário leva aos títulos", async () => {
    const toc = page.getByRole("navigation", { name: "Neste documento" });
    await expect(toc.getByRole("link")).toHaveText(["Visão geral", "Tarefas", "Decisões"]);
    await toc.getByRole("link", { name: "Decisões" }).click();
    await expect(page).toHaveURL(/#decisoes$/);
    await expect(page.locator("#decisoes")).toBeInViewport();
  });

  await test.step("marcar o checklist salva sem sair da leitura", async () => {
    await page.getByRole("checkbox", { name: "Revisar contrato" }).check();
    await expect(page.getByText("Salvo")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("checkbox", { name: "Revisar contrato" })).toBeChecked();
    await expectAccessible(page, "visualização do documento");
  });

  await test.step("duplo clique abre a escrita com a palavra selecionada", async () => {
    // sobre a primeira palavra (o centro da linha pode cair no vazio à direita do texto)
    await page.getByText("Usar o fornecedor B.").dblclick({ position: { x: 8, y: 10 } });
    await expect(page.getByRole("tab", { name: "Escrever" })).toHaveAttribute("data-state", "active");
    await expect(content).toBeFocused();
    const selected = await content.evaluate((el: HTMLTextAreaElement) =>
      el.value.slice(el.selectionStart, el.selectionEnd)
    );
    expect(selected).toBe("Usar");
  });
});

test.describe("modo dividido", () => {
  // o modo dividido só aparece com a área do documento larga
  test.use({ viewport: { width: 1600, height: 900 } });

  test("rolar o texto leva a visualização ao mesmo trecho, e o contrário também", async ({ page }) => {
    await signUp(page, "Pessoa Dividido");
    await createWorkspace(page, "Dividido E2E");
    await createDocument(page, "Manual");
    const sections = Array.from(
      { length: 40 },
      (_, i) =>
        `## Seção ${i + 1}\n\n${"Texto de exemplo para ocupar espaço na página. ".repeat(i % 3 ? 2 : 8)}`
    ).join("\n\n");
    const content = page.locator("#doc-content");
    await content.fill(sections);
    await page.getByRole("tab", { name: "Dividido" }).click();
    const preview = page.getByLabel("Visualização");
    // espera os dois painéis montados e com o que rolar
    await expect(preview.locator("#secao-40")).toBeAttached();
    await expect
      .poll(() => content.evaluate((el: HTMLTextAreaElement) => el.scrollHeight - el.clientHeight))
      .toBeGreaterThan(1000);

    /** Distância do título até o topo do painel, em fração da altura visível (0 = no topo). */
    const headingPosition = (n: number) =>
      preview.evaluate((el, id) => {
        const h = el.querySelector(`#${id}`)!.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        return (h.top - box.top) / box.height;
      }, `secao-${n}`);

    await test.step("texto → visualização", async () => {
      // rola o texto até perto da linha da Seção 30 (proporcional: as seções têm tamanhos parecidos)
      await content.evaluate((el: HTMLTextAreaElement) => {
        const pos = el.value.indexOf("## Seção 30");
        el.scrollTop = (el.scrollHeight * pos) / el.value.length;
      });
      await expect.poll(() => headingPosition(30)).toBeGreaterThan(-0.35);
      await expect.poll(() => headingPosition(30)).toBeLessThan(0.35);
    });

    await test.step("visualização → texto", async () => {
      await preview.evaluate((el) => {
        const h = el.querySelector<HTMLElement>("#secao-8")!;
        el.scrollTop += h.getBoundingClientRect().top - el.getBoundingClientRect().top;
      });
      const ratio = () =>
        content.evaluate((el: HTMLTextAreaElement) => {
          const expected = (el.scrollHeight * el.value.indexOf("## Seção 8")) / el.value.length;
          return (el.scrollTop - expected) / el.clientHeight;
        });
      await expect.poll(ratio).toBeGreaterThan(-0.35);
      await expect.poll(ratio).toBeLessThan(0.35);
    });
  });
});
