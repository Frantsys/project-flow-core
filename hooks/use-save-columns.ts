"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateProjectStatusesAction } from "@/server/actions/project.actions";
import type { StatusDTO } from "@/server/db/types";

/** Grava a lista inteira de colunas (a action valida e move as tarefas de colunas removidas). */
export function useSaveColumns(projectId: string) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const save = (
    next: StatusDTO[],
    options: { moveTasksTo?: Record<string, string>; done?: () => void } = {}
  ) =>
    startTransition(async () => {
      const result = await updateProjectStatusesAction({
        projectId,
        statuses: next.map(({ id, name, category, color, wipLimit }) => ({
          id: id || undefined,
          name,
          category,
          color,
          wipLimit,
        })),
        moveTasksTo: options.moveTasksTo,
      });
      if (!result.success) return void toast.error(result.error);
      options.done?.();
      router.refresh();
    });
  return { save, pending };
}
