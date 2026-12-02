import { cn } from "@/lib/utils";

/**
 * Um trecho da parede com título: sem cartão branco por trás (o padrão da categoria que a direção
 * recusa), só o título sublinhado a caneta, como as colunas do quadro. Usado na visão geral e nos
 * relatórios; formulários continuam em cartões, que é o que se espera numa tela de ajustes.
 */
export function WallPanel({
  title,
  description,
  action,
  children,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-4", className)}>
      <header className="flex flex-col gap-1">
        <div className="flex items-end justify-between gap-3 border-b-2 border-foreground pb-1.5">
          <h2 className="font-heading text-[17px] font-bold">{title}</h2>
          {action}
        </div>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </header>
      {children}
    </section>
  );
}

/** As mesmas regras para quem já monta o painel com Card/CardHeader/CardContent (visão geral). */
export const wallCard = "gap-4 rounded-none border-0 bg-transparent py-0 shadow-none ring-0";
export const wallCardHeader = "border-b-2 border-foreground px-0 pb-2 [.border-b]:pb-2";
export const wallCardTitle = "font-heading text-[17px] font-bold";
export const wallCardContent = "px-0";
