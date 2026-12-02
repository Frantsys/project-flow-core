"use client";

import { useImperativeHandle, useRef, useState } from "react";
import {
  attachmentMarkdown,
  continueList,
  insertBlock,
  insertInline,
  link,
  prefixLines,
  TABLE_TEMPLATE,
  wrap,
  type Change,
  type Selection,
} from "@/lib/markdown-edit";
import { cn } from "@/lib/utils";
import { useAttachmentUpload } from "@/hooks/use-attachment-upload";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { MarkdownToolbar, type ToolbarAction } from "@/components/molecules/markdown-toolbar";

export interface MarkdownEditorHandle {
  /** Insere Markdown no cursor (ou no fim, se o texto nunca recebeu foco). */
  insert: (markdown: string) => void;
  /** Põe o cursor em `pos` (selecionando `length` caracteres) e rola o texto até lá. */
  focusAt: (pos: number, length?: number) => void;
  /** O textarea, para a rolagem sincronizada do modo dividido. */
  element: () => HTMLTextAreaElement | null;
}

/**
 * Textarea de Markdown com barra de formatação, atalhos (Ctrl B/I/K), continuação de listas no
 * Enter e envio de arquivos ao colar ou soltar (entram como anexo e o link vai para o texto).
 * As edições usam `insertText` para o Ctrl+Z do navegador desfazer cada uma.
 */
export function MarkdownEditor({
  ref,
  value,
  onChange,
  documentId,
  attachmentCount,
  className,
}: {
  ref?: React.Ref<MarkdownEditorHandle>;
  value: string;
  onChange: (value: string) => void;
  documentId: string;
  attachmentCount: number;
  className?: string;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { upload, uploading } = useAttachmentUpload(documentId, attachmentCount);

  const selection = (): Selection => {
    const ta = area.current!;
    return { value: ta.value, start: ta.selectionStart, end: ta.selectionEnd };
  };

  function apply(c: Change) {
    const ta = area.current;
    if (!ta) return;
    ta.focus();
    ta.setSelectionRange(c.from, c.to);
    // insertText entra no histórico de desfazer; texto vazio com seleção = apagar
    const ok =
      c.text === "" && c.from !== c.to
        ? document.execCommand("delete")
        : document.execCommand("insertText", false, c.text);
    if (!ok) {
      // navegador sem execCommand: aplica pelo estado (sem desfazer nativo)
      onChange(ta.value.slice(0, c.from) + c.text + ta.value.slice(c.to));
      requestAnimationFrame(() => ta.setSelectionRange(c.selStart, c.selEnd));
      return;
    }
    ta.setSelectionRange(c.selStart, c.selEnd);
  }

  useImperativeHandle(ref, () => ({
    element: () => area.current,
    focusAt: (pos, length = 0) => {
      const ta = area.current;
      if (!ta) return;
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(pos, pos + length);
      // a linha do cursor a um terço da altura (aproximado: linhas longas quebram em mais de uma)
      const line = ta.value.slice(0, pos).split("\n").length - 1;
      const lineHeight = parseFloat(getComputedStyle(ta).lineHeight) || 24;
      ta.scrollTop = Math.max(0, line * lineHeight - ta.clientHeight / 3);
      ta.scrollIntoView({ block: "nearest" });
    },
    insert: (markdown) => {
      const ta = area.current;
      if (!ta) return;
      const s = selection();
      // nunca focado: o cursor está no começo; o anexo faz mais sentido no fim
      const at =
        document.activeElement === ta || s.start > 0
          ? s
          : { ...s, start: s.value.length, end: s.value.length };
      // imagem em linha própria; link no meio de uma frase, ou parágrafo próprio se a linha está
      // vazia ou é uma imagem
      const line = at.value.slice(at.value.lastIndexOf("\n", at.start - 1) + 1, at.start).trim();
      const ownLine = markdown.startsWith("![") || line === "" || line.startsWith("![");
      apply(ownLine ? insertBlock(at, markdown) : insertInline(at, markdown));
    },
  }));

  async function uploadAndInsert(files: File[]) {
    if (files.length === 0) return;
    const done = await upload(files);
    if (done.length === 0) return;
    const md = done.map(attachmentMarkdown).join("\n");
    const s = selection();
    apply(done.some((d) => d.contentType.startsWith("image/")) ? insertBlock(s, md) : insertInline(s, md));
  }

  function run(action: ToolbarAction) {
    const s = selection();
    const changes: Record<Exclude<ToolbarAction, "attach">, () => Change> = {
      h2: () => prefixLines(s, "## "),
      h3: () => prefixLines(s, "### "),
      bold: () => wrap(s, "**"),
      italic: () => wrap(s, "_"),
      strike: () => wrap(s, "~~"),
      code: () => wrap(s, "`", "código"),
      link: () => link(s),
      ul: () => prefixLines(s, "- "),
      ol: () => prefixLines(s, "1. "),
      task: () => prefixLines(s, "- [ ] "),
      quote: () => prefixLines(s, "> "),
      codeblock: () => {
        const inner = s.value.slice(s.start, s.end) || "código";
        return insertBlock(s, "```\n" + inner + "\n```", [4, 4 + inner.length]);
      },
      table: () => insertBlock(s, TABLE_TEMPLATE, [2, 8]),
      hr: () => insertBlock(s, "---"),
    };
    if (action === "attach") fileInput.current?.click();
    else apply(changes[action]());
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (mod && !e.shiftKey && !e.altKey && (key === "b" || key === "i" || key === "k")) {
      e.preventDefault();
      // Ctrl+K no texto é link, não a busca global
      e.stopPropagation();
      run(key === "b" ? "bold" : key === "i" ? "italic" : "link");
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && !mod && !e.nativeEvent.isComposing) {
      const c = continueList(selection());
      if (c) {
        e.preventDefault();
        apply(c);
      }
    }
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <MarkdownToolbar onAction={run} />
      <input
        ref={fileInput}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          void uploadAndInsert(files);
        }}
      />
      <div className="relative flex min-h-0 flex-1 flex-col">
        <label htmlFor="doc-content" className="sr-only">
          Conteúdo
        </label>
        <Textarea
          ref={area}
          id="doc-content"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onPaste={(e) => {
            const files = [...e.clipboardData.files];
            if (files.length === 0) return; // texto colado segue normal
            e.preventDefault();
            void uploadAndInsert(files);
          }}
          onDragOver={(e) => {
            if (!e.dataTransfer.types.includes("Files")) return;
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            if (e.dataTransfer.files.length === 0) return;
            e.preventDefault();
            setDragging(false);
            // o textarea não informa a posição do drop: o link entra onde está o cursor
            void uploadAndInsert([...e.dataTransfer.files]);
          }}
          spellCheck
          placeholder="Escreva aqui. Use a barra acima ou Markdown: # títulos, - listas, **negrito**, - [ ] tarefas. Cole ou solte arquivos para anexar."
          className={cn(
            "min-h-[60svh] flex-1 resize-none border-transparent px-1 font-mono text-[14px] leading-relaxed shadow-none focus-visible:border-input",
            dragging && "border-primary bg-primary/5"
          )}
        />
        {uploading > 0 && (
          <p
            role="status"
            className="absolute right-2 bottom-2 inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-xs text-muted-foreground shadow-sm"
          >
            <Spinner /> Enviando {uploading} arquivo(s)…
          </p>
        )}
      </div>
    </div>
  );
}
