import { Suspense } from "react";
import { Reveal } from "@/components/atoms/reveal";
import Link from "next/link";
import type { Metadata } from "next";
import { PartyPopper } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getMyOpenTasks } from "@/server/services/my-work.service";
import { groupByDue } from "@/lib/my-work";
import { fullDate, noteBg, todayInBrazil, typeLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { AppHeader } from "@/components/organisms/app/app-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { VoteDots } from "@/components/atoms/vote-dots";

export const metadata: Metadata = { title: "Minhas tarefas" };

export default function MyWorkPage() {
  return (
    <div className="min-h-svh">
      <AppHeader current="/my-work" />
      <main className="mx-auto flex w-full max-w-[880px] flex-col gap-6 px-6 py-10">
        <div>
          <h1 className="mb-1 text-2xl font-semibold tracking-tight">Minhas tarefas</h1>
          <p className="text-sm text-muted-foreground">
            Tudo o que está com você e ainda não foi concluído, em todos os workspaces.
          </p>
        </div>
        <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
          <Reveal>
            <MyTasks />
          </Reveal>
        </Suspense>
      </main>
    </div>
  );
}

async function MyTasks() {
  const user = await requireUser();
  const tasks = await getMyOpenTasks(user.id);
  const today = todayInBrazil();
  const groups = groupByDue(tasks, today);

  if (groups.length === 0) {
    return (
      <Empty className="border bg-background">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <PartyPopper aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Nada pendente com você</EmptyTitle>
          <EmptyDescription>
            Quando alguém atribuir uma tarefa a você, ela aparece aqui, organizada pelo prazo.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  // cada grupo de prazo é uma coluna da parede; as tarefas são notas na cor do tipo
  return (
    <div className="grid items-start gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`grp-${group.id}`} className="flex flex-col gap-2.5">
          <h2
            id={`grp-${group.id}`}
            className={cn(
              "flex items-center gap-2 border-b-2 pb-1.5 font-heading text-[15px] font-bold",
              group.id === "overdue" ? "border-destructive" : "border-foreground"
            )}
          >
            {group.label}
            <span className="font-sans text-sm font-medium text-muted-foreground">{group.tasks.length}</span>
          </h2>
          <ul className="flex flex-col gap-2.5">
            {group.tasks.map((t) => (
              <li key={t.id}>
                <Link
                  href={t.href}
                  className={cn(
                    "flex flex-col gap-1.5 rounded-[3px] px-3 py-2.5 text-note-ink transition-[translate] outline-none hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none",
                    noteBg[t.type]
                  )}
                >
                  <span className="flex items-center gap-2 text-[11px] font-semibold tracking-wide uppercase opacity-80">
                    <span>
                      <span className="font-mono">{t.code}</span> · {typeLabel[t.type]}
                    </span>
                    <VoteDots priority={t.priority} className="ml-auto [&>span]:size-1.5" />
                  </span>
                  <span className="font-heading text-[15px] leading-snug font-bold">{t.title}</span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium">
                    <span className="rounded-[3px] bg-note-ink/10 px-1.5 leading-5">{t.status}</span>
                    {t.dueDate && (
                      <span
                        className={cn(
                          "leading-5",
                          group.id === "overdue" || group.id === "today"
                            ? "rounded-[3px] bg-note-ink px-1.5 text-white"
                            : "opacity-80"
                        )}
                      >
                        {fullDate(`${t.dueDate}T12:00:00Z`)}
                      </span>
                    )}
                    <span className="w-full truncate opacity-80">
                      {t.project.name} · {t.workspace.name}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
