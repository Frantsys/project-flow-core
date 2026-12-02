import { Logo } from "@/components/atoms/logo";
import { noteBg } from "@/lib/labels";
import { cn } from "@/lib/utils";

// o que um time pequeno prende na parede numa segunda-feira (exemplo, só decoração)
const NOTES = [
  { text: "Planejar a Sprint 3", type: "TASK", tilt: "-rotate-3", place: "self-start" },
  { text: "Revisar o login com GitHub", type: "STORY", tilt: "rotate-2", place: "self-end" },
  { text: "Bug: contraste no modo escuro", type: "BUG", tilt: "-rotate-1", place: "ml-10" },
] as const;

export default function AuthLayout({ children }: LayoutProps<"/auth">) {
  return (
    <div className="flex min-h-svh flex-wrap">
      {/* o painel é a parede azul-caneta do trilho, com notas presas; no celular ficam só nome e frase */}
      <section className="rail flex flex-[1_1_420px] flex-col justify-between gap-10 bg-sidebar p-10 text-sidebar-foreground">
        <Logo className="text-white" />
        <div aria-hidden="true" className="flex max-w-sm flex-col gap-4 max-md:hidden">
          {NOTES.map((n) => (
            <span
              key={n.text}
              className={cn(
                "w-56 rounded-[3px] px-4 py-3.5 font-heading text-[17px] leading-snug font-bold text-note-ink",
                noteBg[n.type],
                n.tilt,
                n.place
              )}
            >
              {n.text}
            </span>
          ))}
        </div>
        <div className="max-w-md">
          <h2 className="mb-3 text-[32px] leading-tight font-extrabold tracking-tight text-balance text-white">
            Workspaces, projetos, sprints e documentos no mesmo fluxo.
          </h2>
          <p className="text-[15px] leading-relaxed">
            Organize o trabalho do time em quadros kanban, planeje sprints e acompanhe cada alteração.
          </p>
        </div>
      </section>
      <main className="flex min-w-0 flex-[999_1_480px] items-center justify-center px-6 py-10">
        <div className="w-full max-w-[380px]">{children}</div>
      </main>
    </div>
  );
}
