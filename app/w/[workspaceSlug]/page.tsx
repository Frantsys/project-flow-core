import { can } from "@/lib/permissions";
import { Reveal } from "@/components/atoms/reveal";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FolderKanban, Plus } from "lucide-react";
import { getWorkspace, requireUser } from "@/lib/session";
import { getProjectsByWorkspaceSlug } from "@/server/services/project.service";
import { getWorkspaceHistory } from "@/server/services/history.service";
import { HistoryList } from "@/components/organisms/app/history-list";
import { roleLabel, todayInBrazil } from "@/lib/labels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { wallCard, wallCardContent, wallCardHeader, wallCardTitle } from "@/components/molecules/wall-panel";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { UserAvatar } from "@/components/atoms/user-avatar";
import { CreateProjectDialog } from "@/components/organisms/projects/create-project-dialog";
import { OnboardingChecklist } from "@/components/organisms/workspaces/onboarding-checklist";
import { NowSection } from "@/components/organisms/workspaces/now-section";
import { getOnboarding } from "@/server/services/onboarding.service";

export default function WorkspaceOverviewPage({ params }: PageProps<"/w/[workspaceSlug]">) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Reveal>
        <Overview params={params} />
      </Reveal>
    </Suspense>
  );
}

async function Overview({ params }: { params: Promise<{ workspaceSlug: string }> }) {
  const { workspaceSlug } = await params;
  const user = await requireUser();
  const [workspace, projects, activity] = await Promise.all([
    getWorkspace(workspaceSlug, user.id),
    getProjectsByWorkspaceSlug(workspaceSlug, user.id),
    getWorkspaceHistory(workspaceSlug, user.id, 8),
  ]);

  if (!workspace || !projects || !activity) notFound();

  const canManage = can(workspace.currentUserRole, "project.manage");
  // o checklist é de quem monta o workspace (dono e admins)
  const onboarding = canManage ? await getOnboarding(workspace.id) : null;
  const newProject = canManage ? (
    <CreateProjectDialog
      workspaceId={workspace.id}
      workspaceSlug={workspace.slug}
      trigger={
        <Button>
          <Plus aria-hidden="true" />
          Novo projeto
        </Button>
      }
    />
  ) : null;

  return (
    <div className="flex flex-col gap-7 p-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="mb-1 text-2xl font-semibold tracking-tight">{workspace.name}</h1>
          <p className="text-sm text-muted-foreground">
            Dono: {workspace.owner.name} · {workspace.stats.projectsCount}{" "}
            {workspace.stats.projectsCount === 1 ? "projeto" : "projetos"} · {workspace.stats.membersCount}{" "}
            {workspace.stats.membersCount === 1 ? "membro" : "membros"}
          </p>
        </div>
        {newProject}
      </div>

      {onboarding && <OnboardingChecklist steps={onboarding} workspaceSlug={workspace.slug} />}

      {projects.length > 0 && (
        <Suspense fallback={<Skeleton className="h-44 rounded-xl" />}>
          <NowSection
            workspaceSlug={workspace.slug}
            projects={projects}
            userId={user.id}
            today={todayInBrazil()}
          />
        </Suspense>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="border-b-2 border-foreground pb-1.5 font-heading text-[17px] font-bold">Projetos</h2>
        {projects.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderKanban aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Nenhum projeto neste workspace</EmptyTitle>
              <EmptyDescription>
                {canManage
                  ? "Crie um projeto para ter um quadro kanban e planejar sprints."
                  : "Peça para um dono ou admin criar o primeiro projeto."}
              </EmptyDescription>
            </EmptyHeader>
            {newProject && <EmptyContent>{newProject}</EmptyContent>}
          </Empty>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/w/${workspace.slug}/projects/${project.key}`}
                className="group rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {/* projeto como um trecho contornado da parede, sem cartão branco */}
                <Card className="h-full rounded-[4px] bg-transparent shadow-none ring-0 transition-colors group-hover:border-foreground">
                  <CardHeader>
                    <CardTitle className="font-heading text-[15px] font-bold">{project.name}</CardTitle>
                    <CardAction>
                      <Badge variant="outline">{project.key}</Badge>
                    </CardAction>
                    <CardDescription className="line-clamp-2 text-[13px]">
                      {project.description || "Sem descrição."}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className={wallCard}>
          <CardHeader className={wallCardHeader}>
            <CardTitle className={wallCardTitle}>Membros</CardTitle>
            <CardAction>
              <Button variant="link" size="sm" asChild>
                <Link href={`/w/${workspace.slug}/settings?tab=membros`}>Gerenciar</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className={wallCardContent}>
            <ItemGroup>
              {workspace.members.map((member) => (
                <Item key={member.id} size="sm" className="px-0">
                  <ItemMedia>
                    <UserAvatar name={member.name} image={member.image} />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>{member.name}</ItemTitle>
                    <ItemDescription>{member.email}</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Badge variant="outline">{roleLabel[member.role]}</Badge>
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          </CardContent>
        </Card>

        <Card className={wallCard}>
          <CardHeader className={wallCardHeader}>
            <CardTitle className={wallCardTitle}>Atividade recente</CardTitle>
            <CardAction>
              <Button variant="link" size="sm" asChild>
                <Link href={`/w/${workspace.slug}/settings?tab=historico`}>Ver tudo</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className={wallCardContent}>
            <HistoryList entries={activity} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-7 p-6 md:p-8" aria-busy="true" aria-label="Carregando workspace">
      <Skeleton className="h-12 w-72" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}
