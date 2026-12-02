import { Children, type ComponentProps, type ElementType } from "react";
import ReactMarkdown, { type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";
import { uniqueSlugger } from "@/lib/markdown-edit";

type HastNode = ExtraProps["node"];

/** Texto puro de um nó (título, item de lista), sem a marcação. */
function textOf(node: HastNode | { type: string; value?: string; children?: unknown[] }): string {
  if (!node) return "";
  if ("value" in node && typeof node.value === "string") return node.value;
  const children = ("children" in node ? node.children : []) as Parameters<typeof textOf>[0][];
  return children.map(textOf).join("");
}

type Tree = { type: string; tagName?: string; properties?: Record<string, unknown>; children?: Tree[] };

/**
 * Plugin rehype: dá a cada título uma âncora (a mesma do sumário, lib/markdown-edit outline).
 * Roda uma vez por leitura do texto, em vez de durante a renderização de cada título.
 */
function rehypeHeadingIds() {
  return (tree: Tree) => {
    const slug = uniqueSlugger();
    const visit = (node: Tree) => {
      if (node.type === "element" && /^h[1-6]$/.test(node.tagName ?? "")) {
        node.properties = { ...node.properties, id: slug(textOf(node as HastNode)) };
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

/** Posição do bloco no texto-fonte: o duplo clique abre a escrita ali, e o checklist marca o item certo. */
const offsetOf = (node: HastNode) => node?.position?.start.offset;

/**
 * Markdown dos documentos (com tabelas e checklists do GFM). Seguro por padrão: o react-markdown
 * não interpreta HTML do texto e limpa links perigosos (javascript:), então não há XSS a tratar.
 */

/** Elemento com as classes do app; tira o `node` que o react-markdown passa e não é atributo HTML. */
function styled<T extends ElementType>(Tag: T, className: string) {
  function Styled({ node, ...props }: ComponentProps<T> & ExtraProps) {
    const Element = Tag as ElementType;
    return <Element className={className} data-offset={offsetOf(node)} {...props} />;
  }
  return Styled;
}

const components: Components = {
  p: styled("p", "my-3 leading-7"),
  ul: styled("ul", "my-3 list-disc pl-6 [&.contains-task-list]:list-none [&.contains-task-list]:pl-1"),
  ol: styled("ol", "my-3 list-decimal pl-6"),
  blockquote: styled("blockquote", "my-4 border-l-2 border-border-strong pl-4 text-text-secondary"),
  pre: styled("pre", "my-4 overflow-x-auto rounded-md bg-muted p-4 text-[13px] leading-6"),
  th: styled("th", "border border-border bg-muted px-3 py-1.5 text-left font-semibold"),
  td: styled("td", "border border-border px-3 py-1.5"),
  hr: () => <hr className="my-6 border-border" />,
  // imagens anexadas ao documento (mesma origem); alt vem do nome do arquivo
  img: ({ node: _node, alt, ...props }) => (
    // eslint-disable-next-line @next/next/no-img-element -- anexo privado servido pela rota do app, sem otimizador
    <img alt={alt ?? ""} loading="lazy" className="my-4 h-auto max-w-full rounded-md border" {...props} />
  ),
  a: ({ node: _node, href, ...props }) => (
    <a
      href={href}
      className="font-medium text-info-fg underline underline-offset-4"
      {...(href?.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...props}
    />
  ),
  code: ({ node: _node, className, ...props }) => (
    <code
      // com className é bloco de código (dentro de <pre>); sem, é código no meio do texto
      className={
        className
          ? `${className} font-mono text-[13px]`
          : "rounded-sm bg-muted px-1 py-0.5 font-mono text-[13px]"
      }
      {...props}
    />
  ),
  table: ({ node: _node, ...props }) => (
    <div className="my-4 overflow-x-auto">
      <table className="w-full border-collapse text-sm" {...props} />
    </div>
  ),
};

const HEADING = {
  h1: "mt-8 mb-3 text-2xl font-semibold tracking-tight first:mt-0",
  h2: "mt-7 mb-2.5 text-xl font-semibold tracking-tight first:mt-0",
  h3: "mt-6 mb-2 text-lg font-semibold first:mt-0",
  h4: "mt-5 mb-2 text-base font-semibold first:mt-0",
  h5: "mt-4 mb-1.5 text-sm font-semibold first:mt-0",
  h6: "mt-4 mb-1.5 text-sm font-semibold text-text-secondary first:mt-0",
} as const;

/**
 * Markdown renderizado. Com `onToggleTask`, os checklists marcam e desmarcam (o editor reescreve o
 * texto); com `onEditAt`, o duplo clique num trecho avisa a posição dele no texto-fonte.
 */
export function Markdown({
  children,
  onToggleTask,
  onEditAt,
}: {
  children: string;
  onToggleTask?: (offset: number) => void;
  onEditAt?: (offset: number, word: string) => void;
}) {
  const heading = (Tag: keyof typeof HEADING) =>
    function Heading({ node, ...props }: ComponentProps<typeof Tag> & ExtraProps) {
      return <Tag data-offset={offsetOf(node)} className={`${HEADING[Tag]} scroll-mt-6`} {...props} />;
    };

  const all: Components = {
    ...components,
    h1: heading("h1"),
    h2: heading("h2"),
    h3: heading("h3"),
    h4: heading("h4"),
    h5: heading("h5"),
    h6: heading("h6"),
    li: ({ node, children: items, className, ...props }) => {
      const offset = offsetOf(node);
      const task = className?.includes("task-list-item");
      const box = task
        ? (node?.children[0] as { properties?: { checked?: boolean } } | undefined)
        : undefined;
      return (
        <li
          data-offset={offset}
          className={`my-1 leading-7 ${task ? "flex items-start gap-2" : ""}`}
          {...props}
        >
          {task && onToggleTask && offset !== undefined ? (
            <>
              <input
                type="checkbox"
                checked={!!box?.properties?.checked}
                onChange={() => onToggleTask(offset)}
                aria-label={textOf(node).trim() || "Item do checklist"}
                className="mt-[7px] size-4 shrink-0 cursor-pointer accent-primary"
              />
              <span className="min-w-0">{Children.toArray(items).slice(1)}</span>
            </>
          ) : task ? (
            <>
              {Children.toArray(items)[0]}
              <span className="min-w-0">{Children.toArray(items).slice(1)}</span>
            </>
          ) : (
            items
          )}
        </li>
      );
    },
  };

  return (
    <div
      className="text-[15px] text-foreground"
      onDoubleClick={
        onEditAt &&
        ((e) => {
          const target = e.target as HTMLElement;
          if (target.closest("a, input, button")) return;
          const block = target.closest<HTMLElement>("[data-offset]");
          if (!block) return;
          onEditAt(Number(block.dataset.offset), window.getSelection()?.toString().trim() ?? "");
        })
      }
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHeadingIds]} components={all}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
