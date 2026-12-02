import { cn } from "@/lib/utils";

const TONES = {
  // verde-escuro fixo: aparece sobre as notas coloridas nos dois temas
  done: "border-note-done text-note-done",
  danger: "border-destructive-text text-destructive-text",
  muted: "border-border-strong text-text-secondary",
} as const;

/**
 * Carimbo da parede da retro: o estado não some, fica carimbado (FEITO, NA LIXEIRA, IRREVERSÍVEL).
 * Levemente torto, contorno de tinta, caixa alta espaçada.
 */
export function Stamp({
  children,
  tone = "done",
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block shrink-0 -rotate-6 border-2 px-1.5 font-heading text-[11px] leading-4 font-extrabold tracking-widest uppercase",
        TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
