import { priorityBadge } from "@/lib/labels";
import type { TaskPriority } from "@/server/db/types";
import { Badge } from "@/components/ui/badge";

/** Prioridade da tarefa com a cor do nível (Baixa, Média, Alta, Urgente). */
export function PriorityBadge({ priority, className }: { priority: TaskPriority; className?: string }) {
  const { label, variant } = priorityBadge[priority];
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}
