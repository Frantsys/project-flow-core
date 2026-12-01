import { revalidatePath } from "next/cache";

/** Quadro, lista, backlog, calendário, relatórios e o painel da tarefa (todos sob o layout do projeto). */
export function revalidateProjectPages() {
  revalidatePath("/w/[workspaceSlug]/projects/[projectKey]", "layout");
}
