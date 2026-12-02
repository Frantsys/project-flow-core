import Link from "next/link";
import type { Metadata } from "next";
import { Bell, ChartColumn, FileText, Keyboard, ShieldCheck, SquareKanban } from "lucide-react";
import { Logo } from "@/components/atoms/logo";
import { Stamp } from "@/components/atoms/stamp";
import { VoteDots } from "@/components/atoms/vote-dots";
import { noteBg } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { TaskPriority, TaskType } from "@/server/db/types";
import { DemoButton } from "@/components/molecules/demo-banner";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: { absolute: "Project Flow · Gestão de projetos para times pequenos" },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
};

const FEATURES = [
  {
    icon: SquareKanban,
    title: "Quadro, lista e calendário",
    text: "Arraste tarefas entre colunas que você mesmo define, ordene em lista ou veja os prazos do mês.",
  },
  {
    icon: ChartColumn,
    title: "Sprints e relatórios",
    text: "Planeje sprints no backlog, acompanhe o progresso e a velocidade do time sem planilha.",
  },
  {
    icon: FileText,
    title: "Documentos do time",
    text: "Processos, atas e decisões em Markdown, organizados em árvore junto dos projetos.",
  },
  {
    icon: Bell,
    title: "Menções e notificações",
    text: "Mencione alguém com @ num comentário e a pessoa é avisada no sino e por e-mail.",
  },
  {
    icon: Keyboard,
    title: "Rápido no teclado",
    text: "Ctrl K busca qualquer tarefa, projeto ou documento e leva você até ele.",
  },
  {
    icon: ShieldCheck,
    title: "Seguro por padrão",
    text: "Papéis por workspace, convites por e-mail com link único e limite de tentativas no login.",
  },
];

const STEPS = [
  { title: "Crie um workspace", text: "Um espaço para o time, com dono, admins e membros." },
  { title: "Convide as pessoas", text: "Cada uma recebe um link por e-mail e entra com o papel certo." },
  { title: "Organize o trabalho", text: "Projetos com quadro, sprints e documentos, tudo no mesmo lugar." },
];

// prévia do quadro como a parede de verdade (dados de exemplo): notas por tipo, pontos de votação,
// carimbo nas concluídas; a nota PF-6 faz o gesto do quadro uma vez, ao carregar
type PreviewNote = { code: string; title: string; type: TaskType; priority: TaskPriority; moving?: boolean };
const PREVIEW: { name: string; notes: PreviewNote[] }[] = [
  {
    name: "A Fazer",
    notes: [
      { code: "PF-12", title: "Notificações de menção", type: "STORY", priority: "MEDIUM" },
      { code: "PF-14", title: "Exportar tarefas em CSV", type: "TASK", priority: "LOW" },
    ],
  },
  {
    name: "Em Andamento",
    notes: [
      { code: "PF-6", title: "Estado vazio do quadro", type: "TASK", priority: "HIGH", moving: true },
      { code: "PF-9", title: "Contraste do modo escuro", type: "BUG", priority: "MEDIUM" },
    ],
  },
  {
    name: "Concluído",
    notes: [
      { code: "PF-1", title: "Filtro de tarefas por sprint", type: "STORY", priority: "HIGH" },
      { code: "PF-3", title: "Login com GitHub", type: "TASK", priority: "MEDIUM" },
    ],
  },
];

export default function Home() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-3 px-6">
          <Logo />
          <nav aria-label="Conta" className="flex items-center gap-2">
            <Button asChild variant="ghost">
              <Link href="/auth/login">Entrar</Link>
            </Button>
            <Button asChild>
              <Link href="/auth/signup">Criar conta</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-[1120px] items-center gap-12 px-6 py-16 md:py-24 lg:grid-cols-[1.05fr_1fr]">
          {/* entrada em cascata: o texto chega primeiro, o quadro de exemplo logo depois */}
          <div className="flex flex-col gap-6 [&>*]:motion-safe:animate-in [&>*]:motion-safe:duration-700 [&>*]:motion-safe:fill-mode-backwards [&>*]:motion-safe:fade-in [&>*]:motion-safe:slide-in-from-bottom-2 [&>*:nth-child(2)]:delay-75 [&>*:nth-child(3)]:delay-150 [&>*:nth-child(4)]:delay-200">
            <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight text-balance md:text-[56px]">
              Projetos, sprints e documentos do time no mesmo fluxo.
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
              O Project Flow junta quadro kanban, backlog com sprints, relatórios e documentação num só lugar,
              para o time saber o que fazer agora e o que vem depois.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/auth/signup">Criar conta grátis</Link>
              </Button>
              <DemoButton>Ver demonstração</DemoButton>
            </div>
            <p className="text-sm text-muted-foreground">
              Grátis para times pequenos. A demonstração abre um workspace de exemplo, só para leitura, sem
              cadastro.
            </p>
          </div>

          <div
            aria-hidden="true"
            className="rounded-[4px] border bg-background bg-[radial-gradient(var(--wall-dot)_1px,transparent_1.25px)] bg-size-[16px_16px] p-5 motion-safe:animate-in motion-safe:delay-150 motion-safe:duration-500 motion-safe:fill-mode-backwards motion-safe:fade-in"
          >
            <p className="mb-4 flex items-center gap-2 font-heading text-[15px] font-bold">
              Project Flow
              <span className="rounded-[3px] border px-1.5 font-sans text-[11px] font-medium text-muted-foreground">
                PF
              </span>
            </p>
            {/* no celular cabem duas colunas legíveis; a terceira fica para telas maiores */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 [&>*:nth-child(3)]:max-sm:hidden">
              {PREVIEW.map((col) => (
                <div key={col.name} className="flex flex-col gap-2.5">
                  <span className="border-b-2 border-foreground pb-1 font-heading text-[13px] font-bold">
                    {col.name}{" "}
                    <span className="font-sans font-medium text-muted-foreground">{col.notes.length}</span>
                  </span>
                  {col.notes.map((n) => (
                    <div
                      key={n.code}
                      className={cn(
                        "flex flex-col gap-1.5 rounded-[3px] p-2.5 text-note-ink",
                        noteBg[n.type],
                        n.moving &&
                          "relative z-10 motion-safe:animate-[note-peel_1.2s_var(--ease-out)_0.8s_both]"
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase opacity-80">
                        <span className="font-mono">{n.code}</span>
                        <VoteDots priority={n.priority} className="ml-auto [&>span]:size-1.5" />
                      </span>
                      <span className="font-heading text-[13px] leading-snug font-bold">{n.title}</span>
                      {col.name === "Concluído" && <Stamp className="self-start">Feito</Stamp>}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="recursos" className="mx-auto max-w-[1120px] px-6 py-16">
          <h2
            id="recursos"
            className="mb-2 border-b-2 border-foreground pb-1.5 text-2xl font-bold tracking-tight"
          >
            Tudo que um time precisa para entregar
          </h2>
          <p className="mb-10 text-muted-foreground">
            Sem integrações para montar e sem curva de aprendizado.
          </p>
          {/* os recursos são notas presas na parede: cores e inclinações alternadas, larguras soltas */}
          <ul className="flex flex-wrap items-start gap-x-6 gap-y-8">
            {FEATURES.map((f, i) => (
              <li
                key={f.title}
                className={cn(
                  "flex w-full flex-col gap-2 rounded-[3px] p-5 text-note-ink sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]",
                  [noteBg.TASK, noteBg.STORY, noteBg.BUG][i % 3],
                  ["-rotate-1", "rotate-[0.6deg]", "rotate-1", "-rotate-[0.6deg]"][i % 4],
                  i % 2 === 1 && "lg:mt-6"
                )}
              >
                <f.icon className="size-5" aria-hidden="true" />
                <h3 className="font-heading text-[17px] leading-snug font-bold">{f.title}</h3>
                <p className="text-sm leading-relaxed">{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="como-funciona" className="mx-auto max-w-[1120px] px-6 py-16">
          <h2
            id="como-funciona"
            className="mb-8 border-b-2 border-foreground pb-1.5 text-2xl font-bold tracking-tight"
          >
            Como funciona
          </h2>
          <ol className="grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="font-heading text-[32px] leading-none font-extrabold">{i + 1}</span>
                <div>
                  <h3 className="mb-1 font-heading text-[17px] font-bold">{s.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          {/* chamada final direto na parede, só com o traço de caneta por cima */}
          <div className="mt-16 flex flex-col items-start gap-4 border-t-2 border-foreground pt-8 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="mb-1 text-[28px] leading-tight font-extrabold tracking-tight">
                Comece em menos de um minuto
              </h2>
              <p className="text-muted-foreground">Crie a conta com e-mail, Google ou GitHub.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/auth/signup">Criar conta grátis</Link>
              </Button>
              <DemoButton>Ver demonstração</DemoButton>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-sm text-muted-foreground">
          <span>© 2026 Project Flow</span>
          <nav aria-label="Rodapé" className="flex gap-4">
            <Link href="/terms" className="hover:text-foreground">
              Termos de uso
            </Link>
            <Link href="/privacy" className="hover:text-foreground">
              Privacidade
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
