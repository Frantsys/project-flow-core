import { priorityBadge } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { TaskPriority } from "@/server/db/types";
import { VoteDots } from "@/components/atoms/vote-dots";

/**
 * Prioridade nas listas: os mesmos pontos de votação das notas do quadro, com o nome ao lado (em
 * tabela o nome ajuda a varrer a coluna). Sem cor de fundo: a cor da tela fica com o tipo da tarefa.
 */
export function PriorityBadge({ priority, className }: { priority: TaskPriority; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap text-text-secondary",
        className
      )}
    >
      <VoteDots priority={priority} className="[&>span]:size-1.5" />
      <span aria-hidden="true">{priorityBadge[priority].label}</span>
    </span>
  );
}
