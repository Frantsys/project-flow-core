"use client";

import { useRouter } from "next/navigation";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskDetail, type TaskDetailProps } from "@/components/organisms/tasks/task-detail";

/**
 * Painel lateral aberto pela rota interceptada: fechar volta para a tela de onde veio.
 * Abre na hora da navegação e o conteúdo chega por Suspense dentro dele. Um Sheet só, do esqueleto
 * aos dados: trocar de modal no meio faria o Radix esconder (aria-hidden) o que abriu por cima.
 */
export function TaskSheet({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  return (
    <Sheet open onOpenChange={(open) => !open && router.back()}>
      <SheetContent showCloseButton={false} className="flex w-full flex-col gap-0 p-0 sm:max-w-[640px]">
        {children}
      </SheetContent>
    </Sheet>
  );
}

/** Conteúdo do painel com a tarefa carregada. */
export function TaskSheetDetail({ title, ...props }: TaskDetailProps & { title: string }) {
  const router = useRouter();

  return (
    <>
      <SheetTitle className="sr-only">{title}</SheetTitle>
      <SheetDescription className="sr-only">Detalhes, subtarefas e comentários da tarefa</SheetDescription>
      <TaskDetail {...props} onClose={() => router.back()} />
    </>
  );
}

/** Enquanto os dados chegam: o clique responde na hora. */
export function TaskSheetSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4 p-5">
      <SheetTitle className="sr-only">Carregando tarefa</SheetTitle>
      <SheetDescription className="sr-only">Carregando os detalhes da tarefa</SheetDescription>
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-9 w-full" />
      {[0, 1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-7 w-2/3" />
      ))}
      <Skeleton className="h-28 w-full" />
    </div>
  );
}
