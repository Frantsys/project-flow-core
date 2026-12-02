"use client";

import { DateField } from "@/components/molecules/date-field";
import { TagsEditor } from "@/components/molecules/tags-editor";
import { undoToast } from "@/lib/undo-toast";
import { can } from "@/lib/permissions";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Ellipsis, Link2, Trash2, X } from "lucide-react";
import { deleteTaskAction, updateTaskAction } from "@/server/actions/task.actions";
import { noteBg, priorityBadge, typeLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { UserAvatar } from "@/components/atoms/user-avatar";
import { TaskComments } from "@/components/organisms/tasks/task-comments";
import { TaskSubtasks } from "@/components/organisms/tasks/task-subtasks";
import { TaskHistory } from "@/components/organisms/tasks/task-history";
import { AiSummary } from "@/components/organisms/tasks/task-ai";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import {
  TASK_PRIORITIES as PRIORITIES,
  TASK_TYPES as TYPES,
  type ProjectSprintSummaryDTO,
  type TaskDetailDTO,
  type StatusDTO,
  type TaskPriority,
  type WorkspaceMemberDTO,
} from "@/server/db/types";
import type { WorkspaceRole } from "@/server/db/models";

const NONE = "none"; // o Select do Radix não aceita valor vazio

type ActionResultLike = { success: true } | { success: false; error: string };

export interface TaskDetailProps {
  task: TaskDetailDTO;
  statuses: StatusDTO[];
  sprints: ProjectSprintSummaryDTO[];
  members: WorkspaceMemberDTO[];
  currentUser: { id: string; role: WorkspaceRole };
  boardUrl: string;
  /** Há chave da IA configurada: mostra resumo e sugestões. */
  aiEnabled?: boolean;
  /** No Sheet, `X` fecha o painel; na página, volta ao quadro. */
  onClose?: () => void;
}

export function TaskDetail({
  task,
  statuses,
  sprints,
  members,
  currentUser,
  boardUrl,
  aiEnabled = false,
  onClose,
}: TaskDetailProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useRefreshOnFocus();
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  // o servidor mudou (outra pessoa editou, refresh ao focar): o campo segue o valor novo,
  // senão um blur sem mudança gravaria o texto antigo por cima
  const [seen, setSeen] = useState({ title: task.title, description: task.description });
  if (seen.title !== task.title || seen.description !== task.description) {
    if (seen.title !== task.title) setTitle(task.title);
    if (seen.description !== task.description) setDescription(task.description);
    setSeen({ title: task.title, description: task.description });
  }
  const [confirmDelete, setConfirmDelete] = useState(false);

  const canDeleteTask = can(currentUser.role, "task.deleteAny") || task.reporter?.id === currentUser.id;

  /** Roda uma action, avisa o erro e atualiza os dados do servidor. */
  function run(action: () => Promise<ActionResultLike>, onSuccess?: () => void) {
    startTransition(async () => {
      const result = await action();
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      onSuccess?.();
      router.refresh();
    });
  }

  const update = (data: Omit<Parameters<typeof updateTaskAction>[0], "taskId">) =>
    run(() => updateTaskAction({ taskId: task.id, ...data }));

  function copyLink() {
    const url = `${window.location.origin}${boardUrl}/tasks/${task.code}`;
    navigator.clipboard.writeText(url).then(
      () => toast.success("Link copiado."),
      () => toast.error("Não foi possível copiar. Copie o endereço da barra do navegador.")
    );
  }

  const done = statuses.find((s) => s.id === task.statusId)?.category === "DONE";
  const assignableSprints = sprints.filter((s) => s.status !== "COMPLETED" || s.id === task.sprint?.id);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* o topo é a nota da tarefa ampliada: a cor do tipo, a tinta por cima; concluída, o carimbo.
          Os botões ficam na tinta da nota (no escuro, as cores da interface seriam claras demais) */}
      <header
        className={cn(
          "flex items-center gap-2.5 px-5 py-3 text-note-ink [&_button]:text-note-ink [&_button]:hover:bg-note-ink/10 [&_button]:hover:text-note-ink [&_button]:aria-expanded:bg-note-ink/10",
          noteBg[task.type]
        )}
      >
        <span className="text-[13px] font-semibold tracking-wide whitespace-nowrap uppercase">
          <span className="font-mono">{task.code}</span> · {typeLabel[task.type]}
        </span>
        {done && (
          <span className="-rotate-6 border-2 border-note-done px-1.5 font-heading text-xs font-extrabold tracking-widest text-note-done uppercase">
            Feito
          </span>
        )}
        {pending && <Spinner />}
        <span className="flex-1" />
        <Button variant="ghost" size="sm" onClick={copyLink}>
          <Link2 aria-hidden="true" />
          Copiar link
        </Button>
        {canDeleteTask && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Mais ações">
                <Ellipsis aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
                <Trash2 aria-hidden="true" />
                Excluir tarefa
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {onClose && (
          <Button variant="ghost" size="icon" aria-label="Fechar" onClick={onClose}>
            <X aria-hidden="true" />
          </Button>
        )}
      </header>

      <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
        <label className="sr-only" htmlFor="task-title">
          Título
        </label>
        <Input
          id="task-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => title.trim() && title !== task.title && update({ title })}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="h-auto border-transparent px-1 font-heading text-[24px] font-bold tracking-tight shadow-none hover:border-input md:text-[24px]"
        />

        <dl className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 text-sm">
          <dt id="lbl-status" className="text-[13px] text-muted-foreground">
            Status
          </dt>
          <dd>
            <Select value={task.statusId} onValueChange={(statusId) => update({ statusId })}>
              <SelectTrigger aria-labelledby="lbl-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statuses.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </dd>

          <dt id="lbl-priority" className="text-[13px] text-muted-foreground">
            Prioridade
          </dt>
          <dd>
            <Select value={task.priority} onValueChange={(v) => update({ priority: v as TaskPriority })}>
              <SelectTrigger aria-labelledby="lbl-priority" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {priorityBadge[p].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </dd>

          <dt id="lbl-type" className="text-[13px] text-muted-foreground">
            Tipo
          </dt>
          <dd>
            <Select value={task.type} onValueChange={(v) => update({ type: v as (typeof TYPES)[number] })}>
              <SelectTrigger aria-labelledby="lbl-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {typeLabel[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </dd>

          <dt id="lbl-assignee" className="text-[13px] text-muted-foreground">
            Responsável
          </dt>
          <dd>
            <Select
              value={task.assignee?.id ?? NONE}
              onValueChange={(v) => update({ assigneeId: v === NONE ? null : v })}
            >
              <SelectTrigger aria-labelledby="lbl-assignee" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Sem responsável</SelectItem>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    <UserAvatar name={m.name} image={m.image} size="sm" />
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </dd>

          <dt className="text-[13px] text-muted-foreground">Relator</dt>
          <dd className="flex min-h-9 items-center gap-2">
            {task.reporter ? (
              <>
                <UserAvatar name={task.reporter.name} image={task.reporter.image} size="sm" />
                {task.reporter.name}
              </>
            ) : (
              <span className="text-muted-foreground">Conta removida</span>
            )}
          </dd>

          <dt id="lbl-sprint" className="text-[13px] text-muted-foreground">
            Sprint
          </dt>
          <dd>
            <Select
              value={task.sprint?.id ?? NONE}
              onValueChange={(v) => update({ sprintId: v === NONE ? null : v })}
            >
              <SelectTrigger aria-labelledby="lbl-sprint" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Sem sprint (backlog)</SelectItem>
                {assignableSprints.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </dd>

          <dt className="text-[13px] text-muted-foreground">
            <label htmlFor="task-points">Story points</label>
          </dt>
          <dd>
            <Input
              id="task-points"
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              key={task.storyPoints ?? ""}
              defaultValue={task.storyPoints ?? ""}
              className="max-w-28"
              onBlur={(e) => {
                const v = e.target.value.trim();
                const next = v === "" ? null : Number(v);
                if (next !== task.storyPoints) update({ storyPoints: next });
              }}
            />
          </dd>

          <dt className="text-[13px] text-muted-foreground">
            <label htmlFor="task-due">Prazo</label>
          </dt>
          <dd>
            <DateField
              id="task-due"
              label="Prazo"
              placeholder="Sem prazo"
              key={task.dueDate ?? ""}
              defaultValue={task.dueDate?.slice(0, 10) ?? ""}
              className="max-w-56"
              onChange={(iso) => update({ dueDate: iso || null })}
            />
          </dd>

          <dt className="text-[13px] text-muted-foreground">
            <label htmlFor="task-tags">Etiquetas</label>
          </dt>
          <dd>
            <TagsEditor
              id="task-tags"
              tags={task.tags}
              suggestions={task.projectTags}
              disabled={pending}
              onChange={(tags) => update({ tags })}
            />
          </dd>
        </dl>

        {(aiEnabled || task.aiSummary) && <AiSummary taskId={task.id} summary={task.aiSummary} />}

        <section className="flex flex-col gap-2" aria-labelledby="sec-description">
          <h3 id="sec-description" className="text-sm font-semibold">
            Descrição
          </h3>
          <Textarea
            aria-labelledby="sec-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            placeholder="Contexto, critérios de aceite, links…"
          />
          {description !== task.description && (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => update({ description })} disabled={pending}>
                Salvar descrição
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDescription(task.description)}>
                Descartar
              </Button>
            </div>
          )}
        </section>

        <TaskSubtasks task={task} aiEnabled={aiEnabled} pending={pending} run={run} />

        <TaskComments
          taskId={task.id}
          comments={task.comments}
          members={members.map((m) => ({ id: m.id, name: m.name }))}
          currentUser={currentUser}
        />

        <Separator />

        <TaskHistory history={task.history} />
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {task.code}?</AlertDialogTitle>
            <AlertDialogDescription>
              “{task.title}” vai para a lixeira com as subtarefas e os comentários. Dá para restaurar por 30
              dias.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                startTransition(async () => {
                  const result = await deleteTaskAction({ taskId: task.id });
                  if (!result.success) return void toast.error(result.error);
                  undoToast(`${task.code} foi para a lixeira.`, result.data.trashId, () =>
                    router.push(`${boardUrl}/tasks/${task.code}`, { scroll: false })
                  );
                  router.replace(boardUrl);
                  router.refresh();
                })
              }
            >
              Excluir tarefa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
