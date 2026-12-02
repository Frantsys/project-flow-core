import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { fullDate, shortDate } from "@/lib/labels";
import { projectMetrics } from "@/lib/project-metrics";
import { cn } from "@/lib/utils";
import { getMyOpenTasks } from "@/server/services/my-work.service";
import { getProjectByKey } from "@/server/services/project.service";
import type { ProjectDTO } from "@/server/db/types";
import { Meter } from "@/components/atoms/meter";
import { TaskTypeIndicator } from "@/components/atoms/task-type-indicator";
import { Button } from "@/components/ui/button";
import { wallCard, wallCardContent, wallCardHeader, wallCardTitle } from "@/components/molecules/wall-panel";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PriorityBadge } from "@/components/atoms/priority-badge";

const MY_TASKS = 5;

/**
 * "O que importa agora" no topo da visão geral: as sprints em andamento de cada projeto e o que
 * está com a pessoa neste workspace (atrasadas primeiro). O resto da página é contexto.
 */
export async function NowSection({
  workspaceSlug,
  projects,
  userId,
  today,
}: {
  workspaceSlug: string;
  projects: ProjectDTO[];
  userId: string;
  /** "AAAA-MM-DD", calculado pela página depois da sessão (Cache Components). */
  today: string;
}) {
  const [details, allMine] = await Promise.all([
    Promise.all(projects.map((p) => getProjectByKey(workspaceSlug, p.key, userId))),
    getMyOpenTasks(userId),
  ]);

  const sprints = details.flatMap((project) => {
    const sprint = project && projectMetrics(project, today).activeSprint;
    return project && sprint ? [{ project, sprint }] : [];
  });

  // atrasadas e com prazo mais perto primeiro; sem prazo no fim
  const mine = allMine
    .filter((t) => t.workspace.slug === workspaceSlug)
    .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));

  return (
    <section aria-labelledby="agora" className="grid gap-4 lg:grid-cols-2">
      <h2 id="agora" className="sr-only">
        Agora
      </h2>

      <Card className={wallCard}>
        <CardHeader className={wallCardHeader}>
          <CardTitle className={wallCardTitle}>Sprints em andamento</CardTitle>
          <CardDescription>
            {sprints.length === 0
              ? "Nenhum projeto tem sprint ativa agora."
              : "Pontos concluídos em cada sprint ativa."}
          </CardDescription>
        </CardHeader>
        {sprints.length > 0 && (
          <CardContent className={`${wallCardContent} flex flex-col gap-5`}>
            {sprints.map(({ project, sprint }) => (
              <div key={project.id} className="flex flex-col gap-1.5">
                <Link
                  href={`/w/${workspaceSlug}/projects/${project.key}/backlog`}
                  className="self-start text-sm font-medium underline-offset-4 hover:underline"
                >
                  {project.name} · {sprint.name}
                </Link>
                {/* a descrição do card já diz que são pontos: a legenda da barra fica com o prazo */}
                <Meter
                  label={`Pontos concluídos em ${project.name} · ${sprint.name}`}
                  caption={
                    sprint.endDate ? (
                      <span className="flex items-center gap-1 text-xs">
                        <CalendarClock className="size-3.5" aria-hidden="true" />
                        termina em {fullDate(sprint.endDate)}
                      </span>
                    ) : (
                      <span className="text-xs">sem data de fim</span>
                    )
                  }
                  value={sprint.donePoints}
                  total={sprint.totalPoints}
                />
              </div>
            ))}
          </CardContent>
        )}
      </Card>

      <Card className={wallCard}>
        <CardHeader className={wallCardHeader}>
          <CardTitle className={wallCardTitle}>Com você neste workspace</CardTitle>
          <CardDescription>
            {mine.length === 0
              ? "Nenhuma tarefa aberta atribuída a você."
              : `${mine.length} ${mine.length === 1 ? "tarefa aberta" : "tarefas abertas"}, as mais urgentes primeiro.`}
          </CardDescription>
          <CardAction>
            <Button variant="link" size="sm" asChild>
              <Link href="/my-work">Ver todas</Link>
            </Button>
          </CardAction>
        </CardHeader>
        {mine.length > 0 && (
          <CardContent className={wallCardContent}>
            <ul className="flex flex-col divide-y">
              {mine.slice(0, MY_TASKS).map((t) => {
                const overdue = !!t.dueDate && t.dueDate < today;
                return (
                  <li key={t.id}>
                    <Link
                      href={t.href}
                      className="flex items-center gap-2.5 rounded-sm py-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <TaskTypeIndicator type={t.type} />
                      <span className="font-mono text-xs whitespace-nowrap text-text-secondary">
                        {t.code}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{t.title}</span>
                      <PriorityBadge priority={t.priority} />
                      <span
                        className={cn(
                          "w-14 text-right text-xs whitespace-nowrap text-muted-foreground",
                          overdue && "font-medium text-destructive-text"
                        )}
                      >
                        {t.dueDate ? shortDate(t.dueDate, new Date(`${today}T00:00:00Z`)) : "—"}
                        {overdue && <span className="sr-only"> (atrasada)</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        )}
      </Card>
    </section>
  );
}
