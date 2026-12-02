"use client";

import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import type { StatusDTO } from "@/server/db/types";
import { CollapsedColumn } from "@/components/organisms/board/collapsed-column";

export function DroppableCollapsed({
  id,
  ...props
}: {
  id: string;
  status: StatusDTO;
  count: number;
  onExpand: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return <CollapsedColumn {...props} dropRef={setNodeRef} isOver={isOver} />;
}

/** Coluna recolhida dentro de uma faixa: só a faixa estreita, que ainda recebe cards. */
export function LaneStrip({ id, label }: { id: string; label: string }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      aria-label={`${label}, recolhida`}
      className={cn(
        "min-h-16 w-11 shrink-0 self-stretch border-t-2 border-foreground bg-muted/60",
        isOver && "bg-primary/5 outline-2 outline-primary/40 outline-dashed"
      )}
    />
  );
}

export function Column({
  id,
  labelledBy,
  label,
  compact,
  children,
}: {
  id: string;
  labelledBy?: string;
  label?: string;
  compact?: boolean;
  children: React.ReactNode;
}) {
  // a coluna também recebe a tarefa, para dar para soltar em coluna vazia
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section
      ref={setNodeRef}
      aria-labelledby={labelledBy}
      aria-label={label}
      className={cn(
        // sem caixa: a coluna é um trecho da parede, marcado só pelo título sublinhado a caneta;
        // ao receber uma nota, o trecho se acende com um contorno tracejado
        "flex w-[264px] shrink-0 flex-col gap-2.5 rounded-sm p-1 transition-colors",
        compact ? "min-h-16" : "min-h-32",
        isOver && "bg-primary/5 outline-2 outline-primary/40 outline-dashed"
      )}
    >
      {children}
    </section>
  );
}
