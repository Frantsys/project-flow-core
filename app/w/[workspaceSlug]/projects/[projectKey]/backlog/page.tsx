import { can } from "@/lib/permissions";
import { Reveal } from "@/components/atoms/reveal";
import { collectTags, filterTasks, parseTaskFilters } from "@/lib/task-filters";
import { TaskFilterBar } from "@/components/organisms/projects/task-filter-bar";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { getProject, getWorkspace, requireUser } from "@/lib/session";
import { getSavedViews } from "@/server/services/view.service";
import { fullDate, pointsLabel, sprintBadge } from "@/lib/labels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TaskTypeIndicator } from "@/components/atoms/task-type-indicator";
import { CreateSprintDialog } from "@/components/organisms/sprints/create-sprint-dialog";
import { SprintActions } from "@/components/organisms/sprints/sprint-actions";
import { UserAvatar } from "@/components/atoms/user-avatar";
import type { ProjectSprintSummaryDTO, TaskDTO } from "@/server/db/types";
import { PriorityBadge } from "@/components/atoms/priority-badge";

export default function BacklogPage({
  params,
  searchParams,
}: PageProps<"/w/[workspaceSlug]/projects/[projectKey]/backlog">) {
  return (
    <Suspense fallback={<BacklogSkeleton />}>
      <Reveal>
        <Backlog params={params} searchParams={searchParams} />
      </Reveal>
    </Suspense>
  );
}

const ORDER = { ACTIVE: 0, PLANNED: 1, COMPLETED: 2 } as const;

async function Backlog({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceSlug: string; projectKey: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ workspaceSlug, projectKey }, query] = await Promise.all([params, searchParams]);
  const filters = parseTaskFilters((k) => {
    const v = query[k];
    return typeof v === "string" ? v : null;
  });
  const user = await requireUser();
  const [workspace, project] = await Promise.all([
    getWorkspace(workspaceSlug, user.id),
    getProject(workspaceSlug, projectKey, user.id),
  ]);

  if (!workspace || !project) notFound();

  const canPlan = can(workspace.currentUserRole, "sprint.manage");
  const base = `/w/${workspace.slug}/projects/${project.key}`;
  const doneIds = new Set(project.statuses.filter((s) => s.category === "DONE").map((s) => s.id));
  const statusName = new Map(project.statuses.map((s) => [s.id, s.name]));
  const sprints = [...project.sprints].sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  const planned = sprints.filter((s) => s.status === "PLANNED").map((s) => ({ id: s.id, name: s.name }));
  const hasActive = sprints.some((s) => s.status === "ACTIVE");
  const visible = filterTasks(project.tasks, filters, user.id);
  const tasksOf = (sprintId: string | null, list = visible) =>
    list.filter((t) => (t.sprint?.id ?? null) === sprintId);

  const open = sprints.filter((s) => s.status !== "COMPLETED");
  const completed = sprints.filter((s) => s.status === "COMPLETED");

  const section = (sprint: ProjectSprintSummaryDTO | null) => {
    const tasks = tasksOf(sprint?.id ?? null);
    return (
      <SprintSection
        key={sprint?.id ?? "backlog"}
        sprint={sprint}
        tasks={tasks}
        statusName={statusName}
        base={base}
        actions={
          sprint && canPlan ? (
            <SprintActions
              sprint={sprint}
              openTaskCodes={tasksOf(sprint.id, project.tasks)
                .filter((t) => !doneIds.has(t.statusId))
                .map((t) => t.code)}
              plannedSprints={planned.filter((p) => p.id !== sprint.id)}
              hasActiveSprint={hasActive}
            />
          ) : null
        }
      />
    );
  };

  return (
    <div className="flex min-w-0 flex-col gap-5 px-6 pt-5 pb-6 md:px-8 md:pb-8">
      <TaskFilterBar
        members={workspace.members}
        tags={collectTags(project.tasks)}
        projectId={project.id}
        views={await getSavedViews(project.id, user.id)}
      />

      {canPlan && (
        <div className="flex justify-end">
          <CreateSprintDialog
            projectId={project.id}
            suggestedName={`Sprint ${project.sprints.length + 1}`}
            trigger={<Button variant="outline">Nova sprint</Button>}
          />
        </div>
      )}
      {open.map(section)}
      {section(null)}

      {completed.length > 0 && (
        <Collapsible className="flex flex-col gap-3">
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="group self-start">
              <ChevronDown
                aria-hidden="true"
                className="transition-transform group-data-[state=closed]:-rotate-90"
              />
              Sprints concluídas ({completed.length})
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="flex flex-col gap-5">{completed.map(section)}</CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
}

function SprintSection({
  sprint,
  tasks,
  statusName,
  base,
  actions,
}: {
  sprint: ProjectSprintSummaryDTO | null;
  tasks: TaskDTO[];
  statusName: Map<string, string>;
  base: string;
  actions: React.ReactNode;
}) {
  const points = tasks.reduce((sum, t) => sum + (t.storyPoints ?? 0), 0);
  const badge = sprint ? sprintBadge[sprint.status] : null;
  const dates =
    sprint?.startDate || sprint?.endDate
      ? ` · ${sprint.startDate ? fullDate(sprint.startDate) : "?"} – ${sprint.endDate ? fullDate(sprint.endDate) : "?"}`
      : "";

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b bg-sidebar py-3">
        <CardTitle className="flex items-center gap-2.5 font-semibold">
          {sprint?.name ?? "Backlog"}
          {badge && <Badge variant={badge.variant}>{badge.label}</Badge>}
        </CardTitle>
        <CardDescription className="text-[13px]">
          {tasks.length} {tasks.length === 1 ? "tarefa" : "tarefas"} · {pointsLabel(points)}
          {dates}
          {sprint?.goal && <span className="block text-text-secondary">Meta: {sprint.goal}</span>}
        </CardDescription>
        {actions && <CardAction>{actions}</CardAction>}
      </CardHeader>
      <CardContent className="px-0">
        {tasks.length === 0 ? (
          <p className="px-5 py-4 text-[13px] text-muted-foreground">
            {sprint
              ? "Nenhuma tarefa. Mova tarefas para cá pelo campo Sprint da tarefa."
              : "Nenhuma tarefa fora de sprints."}
          </p>
        ) : (
          <Table>
            <TableHeader className="sr-only">
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Título</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Prioridade</TableHead>
                <TableHead>Pontos</TableHead>
                <TableHead>Responsável</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task) => {
                return (
                  <TableRow key={task.id}>
                    <TableCell className="w-28 pl-5">
                      <span className="inline-flex items-center gap-2">
                        <TaskTypeIndicator type={task.type} />
                        <span className="font-mono text-xs font-medium text-text-secondary">{task.code}</span>
                      </span>
                    </TableCell>
                    <TableCell className="font-medium whitespace-normal">
                      <Link
                        href={`${base}/tasks/${task.code}`}
                        scroll={false}
                        className="underline-offset-4 hover:underline"
                      >
                        {task.title}
                      </Link>
                    </TableCell>
                    <TableCell className="w-36">
                      <Badge variant="outline">{statusName.get(task.statusId)}</Badge>
                    </TableCell>
                    <TableCell className="w-28">
                      <PriorityBadge priority={task.priority} />
                    </TableCell>
                    <TableCell className="w-20 text-text-secondary tabular-nums">
                      {task.storyPoints === null ? "—" : pointsLabel(task.storyPoints)}
                    </TableCell>
                    <TableCell className="w-12 pr-5">
                      {task.assignee ? (
                        <UserAvatar name={task.assignee.name} image={task.assignee.image} size="sm" />
                      ) : (
                        <span className="text-muted-foreground" title="Sem responsável">
                          —
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function BacklogSkeleton() {
  return (
    <div
      className="flex flex-col gap-5 px-6 pt-5 pb-6 md:px-8"
      aria-busy="true"
      aria-label="Carregando backlog"
    >
      <Skeleton className="h-9 w-full max-w-3xl" />
      {[0, 1].map((i) => (
        <Skeleton key={i} className="h-44 rounded-xl" />
      ))}
    </div>
  );
}
