import { cn } from "@/lib/utils";

/**
 * A nota que caiu da parede: o 404 e as telas de erro. Torta, com a sombra de quem descolou.
 * `tone` usa as cores das notas: amarela para "não achei", rosa (a do bug) para "deu erro".
 */
export function FallenNote({
  children,
  tone = "task",
  className,
}: {
  children: React.ReactNode;
  tone?: "task" | "bug";
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-24 rotate-[9deg] items-center justify-center rounded-[3px] font-heading text-[28px] font-extrabold text-note-ink shadow-[6px_12px_20px_rgba(21,23,43,0.2)]",
        tone === "task" ? "bg-note-task" : "bg-note-bug",
        className
      )}
    >
      {children}
    </span>
  );
}
