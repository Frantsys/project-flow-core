import { typeLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { TaskType } from "@/server/db/types";

// a mesma cor da nota do quadro, em miniatura; o bug também muda de forma (não só a cor)
const NOTE: Record<TaskType, string> = {
  TASK: "bg-note-task rounded-[2px]",
  BUG: "bg-note-bug rounded-full",
  STORY: "bg-note-story rounded-[2px]",
};

/** Tipo da tarefa como uma mininota na cor do tipo, com contorno de tinta para aparecer no branco. */
export function TaskTypeIndicator({ type }: { type: TaskType }) {
  return (
    <span
      role="img"
      aria-label={`Tipo: ${typeLabel[type]}`}
      title={typeLabel[type]}
      className={cn("inline-block size-3 shrink-0 border border-note-ink/45", NOTE[type])}
    />
  );
}
