import { priorityBadge } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { TaskPriority } from "@/server/db/types";

const DOTS: Record<TaskPriority, number> = { LOW: 1, MEDIUM: 2, HIGH: 3, URGENT: 4 };

/**
 * Prioridade como os adesivos de votação da retro: de uma (baixa) a quatro bolinhas (urgente).
 * Sempre na cor da tinta (as notas mudam de cor, a tinta não); o nome vai para leitores de tela.
 */
export function VoteDots({ priority, className }: { priority: TaskPriority; className?: string }) {
  const label = `Prioridade: ${priorityBadge[priority].label}`;
  return (
    <span role="img" aria-label={label} title={label} className={cn("inline-flex gap-[3px]", className)}>
      {Array.from({ length: DOTS[priority] }, (_, i) => (
        <span key={i} className="size-2 rounded-full bg-current" />
      ))}
    </span>
  );
}
