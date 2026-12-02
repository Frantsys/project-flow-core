import { Suspense } from "react";
import { Reveal } from "@/components/atoms/reveal";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskDetailLoader } from "@/components/organisms/tasks/task-detail-loader";

/** Tarefa aberta por link direto ou recarregando a página: tela própria. */
export default function TaskPage({
  params,
}: PageProps<"/w/[workspaceSlug]/projects/[projectKey]/tasks/[code]">) {
  return (
    // mesma margem das outras abas do projeto: o cartão começa alinhado ao título, não no meio da tela
    <div className="flex w-full max-w-3xl flex-col px-6 pt-5 pb-6 md:px-8 md:pb-8">
      <div className="flex min-h-[70svh] flex-col overflow-hidden rounded-xl border bg-card">
        <Suspense fallback={<Skeleton className="m-5 h-96" />}>
          <Reveal>
            <TaskDetailLoader params={params} variant="page" />
          </Reveal>
        </Suspense>
      </div>
    </div>
  );
}
