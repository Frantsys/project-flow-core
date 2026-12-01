/**
 * Edições de Markdown sobre o texto e a seleção de um textarea. Funções puras: recebem o texto e a
 * seleção e devolvem o trecho a trocar e onde a seleção fica, para o editor aplicar com
 * `insertText` (assim o Ctrl+Z do navegador continua funcionando).
 */

export interface Selection {
  value: string;
  start: number;
  end: number;
}

/** Troca `value.slice(from, to)` por `text` e deixa selecionado de `selStart` a `selEnd`. */
export interface Change {
  from: number;
  to: number;
  text: string;
  selStart: number;
  selEnd: number;
}

/** Envolve a seleção (ou um texto de exemplo) com `mark`; se já está envolvida, tira. */
export function wrap({ value, start, end }: Selection, mark: string, placeholder = "texto"): Change {
  const selected = value.slice(start, end);
  const m = mark.length;
  // já marcado por fora da seleção: **|texto|** → texto
  if (value.slice(start - m, start) === mark && value.slice(end, end + m) === mark) {
    return { from: start - m, to: end + m, text: selected, selStart: start - m, selEnd: end - m };
  }
  // a seleção inclui as marcas: |**texto**| → texto
  if (selected.length >= 2 * m && selected.startsWith(mark) && selected.endsWith(mark)) {
    const inner = selected.slice(m, -m);
    return { from: start, to: end, text: inner, selStart: start, selEnd: start + inner.length };
  }
  const inner = selected || placeholder;
  return {
    from: start,
    to: end,
    text: mark + inner + mark,
    selStart: start + m,
    selEnd: start + m + inner.length,
  };
}

const lineStart = (value: string, at: number) => value.lastIndexOf("\n", at - 1) + 1;
const lineEnd = (value: string, at: number) => {
  const i = value.indexOf("\n", at);
  return i === -1 ? value.length : i;
};

// prefixos de bloco que se excluem entre si (trocar "- " por "1. " em vez de empilhar)
const BLOCK_PREFIX = /^(#{1,6} |> |- \[[ xX]\] |[-*+] |\d+\. )/;

/**
 * Põe `prefix` no começo de cada linha da seleção ("## ", "- ", "- [ ] ", "> ", "1. ").
 * Se todas as linhas já têm esse prefixo, tira. Listas numeradas contam 1., 2., 3.
 */
export function prefixLines({ value, start, end }: Selection, prefix: string): Change {
  const from = lineStart(value, start);
  const to = lineEnd(value, end);
  const lines = value.slice(from, to).split("\n");
  const numbered = prefix === "1. ";
  const has = (l: string) => (numbered ? /^\d+\. /.test(l) : l.startsWith(prefix));
  const removing = lines.every((l) => has(l) || l.trim() === "");

  const next = lines.map((l, i) => {
    if (removing) return l.replace(BLOCK_PREFIX, "");
    if (l.trim() === "" && lines.length > 1) return l;
    const bare = l.replace(BLOCK_PREFIX, "");
    return (numbered ? `${i + 1}. ` : prefix) + bare;
  });
  const text = next.join("\n");
  // linha única: o cursor acompanha o prefixo; várias: seleciona o bloco todo
  if (lines.length === 1) {
    const delta = text.length - lines[0]!.length;
    const pos = Math.max(from, end + delta);
    return { from, to, text, selStart: Math.max(from, start + delta), selEnd: pos };
  }
  return { from, to, text, selStart: from, selEnd: from + text.length };
}

/** Link com a seleção como texto; sem seleção, "[texto](url)" com a url selecionada. */
export function link({ value, start, end }: Selection, url = "https://"): Change {
  const label = value.slice(start, end) || "texto";
  const text = `[${label}](${url})`;
  const urlStart = start + label.length + 3;
  return { from: start, to: end, text, selStart: urlStart, selEnd: urlStart + url.length };
}

/** Insere um bloco em linhas próprias (separado do que vem antes e depois por linha em branco). */
export function insertBlock(
  { value, start, end }: Selection,
  block: string,
  select?: [number, number]
): Change {
  const before = value.slice(0, start);
  const after = value.slice(end);
  const lead = before === "" || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
  const trail = after === "" || after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
  const text = lead + block + trail;
  const base = start + lead.length;
  const [a, b] = select ?? [block.length, block.length];
  return { from: start, to: end, text, selStart: base + a, selEnd: base + b };
}

/** Insere no cursor, com um espaço antes se estiver colado numa palavra. */
export function insertInline({ value, start, end }: Selection, snippet: string): Change {
  const glued = start > 0 && !/\s/.test(value[start - 1]!);
  const text = (glued ? " " : "") + snippet;
  return { from: start, to: end, text, selStart: start + text.length, selEnd: start + text.length };
}

/**
 * Enter numa linha de lista: continua a lista ("- ", "- [ ] ", "1. " → "2. ", "> ").
 * Enter num item vazio sai da lista (apaga o marcador). Devolve null quando não é lista.
 */
export function continueList({ value, start, end }: Selection): Change | null {
  if (start !== end) return null;
  const from = lineStart(value, start);
  const line = value.slice(from, start);
  const m = /^(\s*)(- \[[ xX]\] |[-*+] |(\d+)\. |> )/.exec(line);
  if (!m) return null;
  const [, indent, kind, num] = m;
  if (line.trim() === kind!.trim()) {
    // item vazio: sai da lista
    return { from, to: start, text: indent!, selStart: from + indent!.length, selEnd: from + indent!.length };
  }
  const nextKind = num ? `${Number(num) + 1}. ` : kind!.startsWith("- [") ? "- [ ] " : kind!;
  const text = `\n${indent}${nextKind}`;
  return { from: start, to: end, text, selStart: start + text.length, selEnd: start + text.length };
}

/** Markdown de um anexo: imagem aparece no texto, o resto vira link. */
export function attachmentMarkdown(a: { name: string; url: string; contentType: string }) {
  const label = a.name.replace(/[[\]]/g, "");
  return a.contentType.startsWith("image/") && a.contentType !== "image/svg+xml"
    ? `![${label}](${a.url})`
    : `[${label}](${a.url})`;
}

/** Palavras e minutos de leitura (200 palavras por minuto, mínimo de 1). */
export function textStats(value: string) {
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  return { words, minutes: Math.max(1, Math.round(words / 200)) };
}

export const TABLE_TEMPLATE = "| Coluna | Coluna |\n| --- | --- |\n| Valor | Valor |";
