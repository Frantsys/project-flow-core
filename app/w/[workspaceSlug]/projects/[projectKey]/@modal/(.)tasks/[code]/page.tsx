import { Suspense } from "react";
import { TaskDetailLoader } from "@/components/organisms/tasks/task-detail-loader";
import { TaskSheet, TaskSheetSkeleton } from "@/components/templates/task-sheet";

/** Tarefa aberta a partir do quadro ou do backlog: painel lateral por cima da tela atual. */
export default function TaskSheetPage({
  params,
}: PageProps<"/w/[workspaceSlug]/projects/[projectKey]/tasks/[code]">) {
  return (
    <TaskSheet>
      <Suspense fallback={<TaskSheetSkeleton />}>
        <TaskDetailLoader params={params} variant="sheet" />
      </Suspense>
    </TaskSheet>
  );
}
