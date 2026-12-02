import { cn } from "@/lib/utils";

/**
 * Um número do projeto, como célula de uma faixa única (StatStrip): sem cartão próprio, para os
 * números lerem como uma régua do quadro e não como quatro cartões de métrica soltos.
 */
export function StatTile({
  label,
  value,
  hint,
  alert = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  /** Número que pede atenção (atrasadas > 0): vira a placa invertida das notas. */
  alert?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 bg-card px-5 py-4">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="flex flex-col gap-0.5">
        <span
          className={cn(
            "self-start font-heading text-[28px] leading-tight font-bold tracking-tight tabular-nums",
            alert && "rounded-[3px] bg-note-ink px-2 text-white"
          )}
        >
          {value}
        </span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </dd>
    </div>
  );
}

/** A faixa de números: uma régua com fios entre as células, quatro lado a lado no desktop. */
export function StatStrip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-4",
        className
      )}
    >
      {children}
    </dl>
  );
}
