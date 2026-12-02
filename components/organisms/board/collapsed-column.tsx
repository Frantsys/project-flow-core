"use client";

import { ArrowRight } from "lucide-react";
import type { StatusDTO } from "@/server/db/types";
import { Button } from "@/components/ui/button";
import { StatusDot } from "@/components/atoms/status-dot";
import { tasksLabel } from "@/components/organisms/board/column-dialogs";

/** Coluna recolhida: uma faixa estreita com cor, nome e total; clicar abre de novo. */
export function CollapsedColumn({
  status,
  count,
  onExpand,
  dropRef,
  isOver,
}: {
  status: StatusDTO;
  count: number;
  onExpand: () => void;
  dropRef: (el: HTMLElement | null) => void;
  isOver: boolean;
}) {
  return (
    <section
      ref={dropRef}
      aria-label={`${status.name}, recolhida, ${tasksLabel(count)}`}
      className={`flex min-h-64 w-11 shrink-0 flex-col items-center gap-2.5 border-t-2 border-foreground bg-muted/60 py-2.5 transition-colors ${isOver ? "bg-primary/5 outline-2 outline-primary/40 outline-dashed" : ""}`}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Expandir a coluna ${status.name}`}
        onClick={onExpand}
      >
        <ArrowRight aria-hidden="true" />
      </Button>
      <StatusDot status={status} />
      <span className="text-sm font-semibold [writing-mode:vertical-rl]" aria-hidden="true">
        {status.name} <span className="font-medium text-muted-foreground">{count}</span>
      </span>
    </section>
  );
}
