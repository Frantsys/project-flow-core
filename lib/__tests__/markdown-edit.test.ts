import { describe, expect, it } from "vitest";
import {
  attachmentMarkdown,
  continueList,
  insertBlock,
  insertInline,
  link,
  prefixLines,
  outline,
  slugify,
  textStats,
  toggleTaskAt,
  wrap,
  type Change,
  type Selection,
} from "@/lib/markdown-edit";

/** Aplica a mudança e marca a seleção com [ ] para ler o resultado de uma vez. */
function apply(sel: Selection, c: Change) {
  const value = sel.value.slice(0, c.from) + c.text + sel.value.slice(c.to);
  return value.slice(0, c.selStart) + "[" + value.slice(c.selStart, c.selEnd) + "]" + value.slice(c.selEnd);
}
/** "ab|cd|ef" → seleção de "cd"; "ab|ef" → cursor entre b e e. */
function sel(marked: string): Selection {
  const a = marked.indexOf("|");
  const b = marked.indexOf("|", a + 1);
  const value = marked.replace(/\|/g, "");
  return b === -1 ? { value, start: a, end: a } : { value, start: a, end: b - 1 };
}

describe("wrap", () => {
  it("envolve a seleção e mantém o texto selecionado", () => {
    const s = sel("um |dois| três");
    expect(apply(s, wrap(s, "**"))).toBe("um **[dois]** três");
  });
  it("sem seleção, insere um exemplo selecionado", () => {
    const s = sel("a |b");
    expect(apply(s, wrap(s, "_"))).toBe("a _[texto]_b");
  });
  it("tira a marca quando já está marcado", () => {
    const s = sel("um **|dois|** três");
    expect(apply(s, wrap(s, "**"))).toBe("um [dois] três");
    const t = sel("um |**dois**| três");
    expect(apply(t, wrap(t, "**"))).toBe("um [dois] três");
  });
});

describe("prefixLines", () => {
  it("põe e tira o prefixo da linha do cursor", () => {
    const s = sel("Título|");
    expect(apply(s, prefixLines(s, "## "))).toBe("## Título[]");
    const t = sel("## Título|");
    expect(apply(t, prefixLines(t, "## "))).toBe("Título[]");
  });
  it("numera várias linhas e troca um prefixo por outro", () => {
    const s = sel("|- a\n- b\n- c|");
    expect(apply(s, prefixLines(s, "1. "))).toBe("[1. a\n2. b\n3. c]");
  });
  it("checklist em várias linhas, pulando as vazias", () => {
    const s = sel("|a\n\nb|");
    expect(apply(s, prefixLines(s, "- [ ] "))).toBe("[- [ ] a\n\n- [ ] b]");
  });
});

describe("link", () => {
  it("usa a seleção como texto e seleciona a url", () => {
    const s = sel("veja |a doc|");
    expect(apply(s, link(s))).toBe("veja [a doc]([https://])");
  });
});

describe("insertBlock", () => {
  it("separa o bloco com linha em branco", () => {
    const s = sel("antes|depois");
    expect(apply(s, insertBlock(s, "---"))).toBe("antes\n\n---[]\n\ndepois");
  });
  it("no começo do texto não põe linha antes", () => {
    const s = sel("|");
    expect(apply(s, insertBlock(s, "```\ncódigo\n```", [4, 10]))).toBe("```\n[código]\n```");
  });
});

describe("insertInline", () => {
  it("põe espaço quando o cursor está colado numa palavra", () => {
    const s = sel("ver|");
    expect(apply(s, insertInline(s, "[a](b)"))).toBe("ver [a](b)[]");
    const t = sel("ver |");
    expect(apply(t, insertInline(t, "[a](b)"))).toBe("ver [a](b)[]");
  });
});

describe("continueList", () => {
  it("continua listas, numeradas e checklists", () => {
    const a = sel("- item|");
    expect(apply(a, continueList(a)!)).toBe("- item\n- []");
    const b = sel("2. item|");
    expect(apply(b, continueList(b)!)).toBe("2. item\n3. []");
    const c = sel("- [x] feito|");
    expect(apply(c, continueList(c)!)).toBe("- [x] feito\n- [ ] []");
  });
  it("Enter em item vazio sai da lista", () => {
    const s = sel("- a\n- |");
    expect(apply(s, continueList(s)!)).toBe("- a\n[]");
  });
  it("fora de lista não faz nada", () => {
    expect(continueList(sel("texto|"))).toBeNull();
  });
});

describe("attachmentMarkdown", () => {
  it("imagem aparece, o resto é link (SVG nunca vira imagem)", () => {
    expect(attachmentMarkdown({ name: "logo.png", url: "/a", contentType: "image/png" })).toBe(
      "![logo.png](/a)"
    );
    expect(attachmentMarkdown({ name: "ata [v2].pdf", url: "/b", contentType: "application/pdf" })).toBe(
      "[ata v2.pdf](/b)"
    );
    expect(attachmentMarkdown({ name: "x.svg", url: "/c", contentType: "image/svg+xml" })).toBe(
      "[x.svg](/c)"
    );
  });
});

describe("textStats", () => {
  it("conta palavras e minutos", () => {
    expect(textStats("")).toEqual({ words: 0, minutes: 1 });
    expect(textStats("um  dois\ntrês")).toEqual({ words: 3, minutes: 1 });
    expect(textStats(Array(1000).fill("a").join(" ")).minutes).toBe(5);
  });
});

describe("toggleTaskAt", () => {
  it("marca e desmarca o item pela posição dele, inclusive numerado e aninhado", () => {
    const v = "- [ ] a\n  - [x] b\n1. [ ] c";
    expect(toggleTaskAt(v, 0)).toBe("- [x] a\n  - [x] b\n1. [ ] c");
    expect(toggleTaskAt(v, v.indexOf("- [x]"))).toBe("- [ ] a\n  - [ ] b\n1. [ ] c");
    expect(toggleTaskAt(v, v.indexOf("1."))).toBe("- [ ] a\n  - [x] b\n1. [x] c");
  });
  it("fora de checklist não mexe", () => {
    expect(toggleTaskAt("- item\ntexto [ ]", 0)).toBeNull();
  });
});

describe("outline", () => {
  it("lista # a ###, limpa a marcação e repete a âncora como o texto renderizado", () => {
    const v = "# Visão **geral**\ntexto\n## Notas\n```\n# não é título\n```\n#### fundo\n### [Notas](x)";
    expect(outline(v)).toEqual([
      { level: 1, text: "Visão geral", slug: "visao-geral" },
      { level: 2, text: "Notas", slug: "notas" },
      { level: 3, text: "Notas", slug: "notas-2" },
    ]);
  });
  it("âncora sem acento nem pontuação", () => {
    expect(slugify("Decisões & próximos passos!")).toBe("decisoes-proximos-passos");
    expect(slugify("???")).toBe("secao");
  });
});
