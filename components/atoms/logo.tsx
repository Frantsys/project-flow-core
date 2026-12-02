import { cn } from "@/lib/utils";

/**
 * Marca do Project Flow: uma nota amarela presa torta na parede, com as três colunas do quadro a
 * caneta. A nota é sempre amarela (funciona sobre fundo claro, escuro e o trilho azul); o nome segue
 * a cor do texto em volta. `inverted` ficou por compatibilidade e não muda mais nada.
 */
export function Logo({ className }: { inverted?: boolean; className?: string }) {
  return (
    <span
      className={cn("flex items-center gap-2.5 font-heading text-[17px] font-bold tracking-tight", className)}
    >
      <svg viewBox="0 0 28 28" className="size-7 shrink-0" aria-hidden="true">
        <g transform="rotate(-6 14 14)">
          <rect x="3" y="3" width="22" height="22" fill="var(--note-task)" />
          <path d="M9 9v10M14 9v6M19 9v8" stroke="var(--note-ink)" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      </svg>
      Project Flow
    </span>
  );
}
