"use client";

import { useEffect } from "react";
import { buildAnchors, mapScroll, type Anchor } from "@/lib/scroll-sync";

// o espelho precisa quebrar as linhas igual ao textarea
const MIRRORED = [
  "boxSizing",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "letterSpacing",
  "lineHeight",
  "tabSize",
  "textIndent",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
] as const;

/**
 * Altura de cada posição do texto dentro do textarea: um espelho invisível com as mesmas medidas e
 * um marcador em cada posição pedida. Mede a quebra de linha de verdade, e não só o número da linha.
 */
function measureEditor(ta: HTMLTextAreaElement, offsets: number[]) {
  const style = getComputedStyle(ta);
  const mirror = document.createElement("div");
  for (const key of MIRRORED) mirror.style[key] = style[key];
  Object.assign(mirror.style, {
    position: "absolute",
    visibility: "hidden",
    top: "0",
    left: "-9999px",
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
    // largura útil do textarea, sem a barra de rolagem
    width: `${ta.clientWidth + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth)}px`,
  });
  const markers: HTMLSpanElement[] = [];
  let last = 0;
  for (const offset of offsets) {
    mirror.append(ta.value.slice(last, offset));
    const marker = document.createElement("span");
    mirror.append(marker);
    markers.push(marker);
    last = offset;
  }
  document.body.append(mirror);
  const tops = markers.map((m) => m.offsetTop);
  mirror.remove();
  return tops;
}

/**
 * Rolagem sincronizada do modo dividido: rolar o texto leva a visualização ao mesmo trecho, e o
 * contrário também. Os blocos da visualização trazem a posição no texto (`data-offset`); as âncoras
 * são medidas de novo quando o texto ou a largura mudam.
 *
 * `preview` vem de um ref de estado (não de useRef): as abas montam o painel depois do primeiro
 * efeito, e o efeito precisa rodar de novo quando ele aparece.
 */
export function useScrollSync(
  getEditor: () => HTMLTextAreaElement | null | undefined,
  preview: HTMLElement | null,
  content: string
) {
  useEffect(() => {
    const ta = getEditor();
    if (!ta || !preview) return;

    let anchors: Anchor[] | null = null;
    // quem rolou por último: o outro painel é movido pelo código e não devolve a rolagem
    let driver: "a" | "b" | null = null;
    let frame = 0;

    const measure = () => {
      const top = preview.getBoundingClientRect().top - preview.scrollTop;
      const blocks = [...preview.querySelectorAll<HTMLElement>("[data-offset]")];
      const byOffset = new Map<number, number>();
      for (const el of blocks) {
        const offset = Number(el.dataset.offset);
        if (!byOffset.has(offset)) byOffset.set(offset, el.getBoundingClientRect().top - top);
      }
      const offsets = [...byOffset.keys()].sort((x, y) => x - y);
      const tops = measureEditor(ta, offsets);
      anchors = buildAnchors(
        offsets.map((o, i) => ({ a: tops[i]!, b: byOffset.get(o)! })),
        ta.scrollHeight - ta.clientHeight,
        preview.scrollHeight - preview.clientHeight
      );
    };

    const follow = (from: "a" | "b") => () => {
      if (driver && driver !== from) return;
      driver = from;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!anchors) measure();
        if (anchors) {
          if (from === "a") preview.scrollTop = mapScroll(anchors, ta.scrollTop, "a");
          else ta.scrollTop = mapScroll(anchors, preview.scrollTop, "b");
        }
        // solta no quadro seguinte, depois do evento de rolagem que a mudança acima dispara
        requestAnimationFrame(() => (driver = null));
      });
    };

    const onEditor = follow("a");
    const onPreview = follow("b");
    const reset = () => (anchors = null);
    ta.addEventListener("scroll", onEditor, { passive: true });
    preview.addEventListener("scroll", onPreview, { passive: true });
    const resize = new ResizeObserver(reset);
    resize.observe(ta);
    resize.observe(preview);
    // a visualização em Markdown chega depois (import dinâmico) dentro de um painel de altura fixa:
    // o tamanho do painel não muda, então quem avisa que o conteúdo mudou é este observador
    const mutations = new MutationObserver(reset);
    mutations.observe(preview, { childList: true, subtree: true });
    // imagens e fontes carregando mudam a altura do texto sem mudar o tamanho dos painéis
    preview.addEventListener("load", reset, true);
    document.fonts?.addEventListener("loadingdone", reset);
    // ao ligar (entrar no modo dividido, texto novo), alinha a visualização a onde o texto já está
    onEditor();

    return () => {
      cancelAnimationFrame(frame);
      ta.removeEventListener("scroll", onEditor);
      preview.removeEventListener("scroll", onPreview);
      preview.removeEventListener("load", reset, true);
      document.fonts?.removeEventListener("loadingdone", reset);
      resize.disconnect();
      mutations.disconnect();
    };
  }, [getEditor, preview, content]);
}
