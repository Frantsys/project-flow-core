"use client";

import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Paperclip,
  Quote,
  SquareCode,
  Strikethrough,
  Table,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export type ToolbarAction =
  | "h2"
  | "h3"
  | "bold"
  | "italic"
  | "strike"
  | "code"
  | "link"
  | "ul"
  | "ol"
  | "task"
  | "quote"
  | "codeblock"
  | "table"
  | "hr"
  | "attach";

const GROUPS: { id: ToolbarAction; label: string; icon: LucideIcon; keys?: string }[][] = [
  [
    { id: "h2", label: "Título", icon: Heading2 },
    { id: "h3", label: "Subtítulo", icon: Heading3 },
  ],
  [
    { id: "bold", label: "Negrito", icon: Bold, keys: "Ctrl B" },
    { id: "italic", label: "Itálico", icon: Italic, keys: "Ctrl I" },
    { id: "strike", label: "Tachado", icon: Strikethrough },
    { id: "code", label: "Código", icon: Code },
    { id: "link", label: "Link", icon: Link2, keys: "Ctrl K" },
  ],
  [
    { id: "ul", label: "Lista", icon: List },
    { id: "ol", label: "Lista numerada", icon: ListOrdered },
    { id: "task", label: "Checklist", icon: ListChecks },
    { id: "quote", label: "Citação", icon: Quote },
  ],
  [
    { id: "codeblock", label: "Bloco de código", icon: SquareCode },
    { id: "table", label: "Tabela", icon: Table },
    { id: "hr", label: "Linha divisória", icon: Minus },
    { id: "attach", label: "Anexar arquivo no texto", icon: Paperclip },
  ],
];

/** Barra de formatação do editor de Markdown. Os botões não tiram o foco do texto. */
export function MarkdownToolbar({
  onAction,
  disabled,
}: {
  onAction: (a: ToolbarAction) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="toolbar"
      aria-label="Formatação"
      className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 rounded-lg border bg-background/95 p-1 backdrop-blur supports-[backdrop-filter]:bg-background/80"
    >
      {GROUPS.map((group, i) => (
        <div key={i} className="flex items-center gap-0.5">
          {i > 0 && <Separator orientation="vertical" className="mx-1 h-5" />}
          {group.map(({ id, label, icon: Icon, keys }) => (
            <Tooltip key={id}>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={keys ? `${label} (${keys})` : label}
                  disabled={disabled}
                  // mousedown padrão tiraria o foco e a seleção do textarea
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onAction(id)}
                >
                  <Icon aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {label}
                {keys && <span className="ml-1.5 opacity-70">{keys}</span>}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      ))}
    </div>
  );
}
