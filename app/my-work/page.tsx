import { Suspense } from "react";
import { Reveal } from "@/components/atoms/reveal";
import Link from "next/link";
import type { Metadata } from "next";
import { PartyPopper } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getMyOpenTasks } from "@/server/services/my-work.service";
import { groupByDue } from "@/lib/my-work";
import { fullDate, todayInBrazil } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { AppHeader } from "@/components/organisms/app/app-header";
import { TaskTypeIndicator } from "@/components/atoms/task-type-indicator";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { PriorityBadge } from "@/components/atoms/priority-badge";

export const metadata: Metadata = { title: "Minhas tarefas" };

export default function MyWorkPage() {
  return (
    <div className="min-h-svh bg-sidebar">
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

  return groups.map((group) => (
    <section key={group.id} aria-labelledby={`grp-${group.id}`} className="flex flex-col gap-2">
      <h2 id={`grp-${group.id}`} className="flex items-center gap-2 text-sm font-semibold">
        {group.label}
        <span className="font-medium text-muted-foreground">{group.tasks.length}</span>
      </h2>
      <Card className="gap-0 py-0">
        <ul className="divide-y">
          {group.tasks.map((t) => {
            return (
              <li key={t.id}>
                <Link
                  href={t.href}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm outline-none hover:bg-muted/60 focus-visible:bg-muted"
                >
                  <TaskTypeIndicator type={t.type} />
                  <span className="font-mono text-xs font-medium text-text-secondary">{t.code}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{t.title}</span>
                  <Badge variant="outline">{t.status}</Badge>
                  <PriorityBadge priority={t.priority} />
                  <span
                    className={cn(
                      "w-24 text-right text-xs text-muted-foreground",
                      group.id === "overdue" && "font-medium text-destructive-text"
                    )}
                  >
                    {t.dueDate ? fullDate(`${t.dueDate}T12:00:00Z`) : "—"}
                  </span>
                  <span className="w-full truncate text-xs text-muted-foreground sm:w-auto">
                    {t.project.name} · {t.workspace.name}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
    </section>
  ));
}
