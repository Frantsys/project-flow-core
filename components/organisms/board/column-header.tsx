"use client";

import { cn } from "@/lib/utils";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Ellipsis,
  Gauge,
  Palette,
  PanelLeftClose,
  Pencil,
  Plus,
  Shapes,
  Trash2,
} from "lucide-react";
import type { StatusCategory, StatusDTO } from "@/server/db/types";
import { STATUS_COLORS, STATUS_COLOR_KEYS, type StatusColor } from "@/lib/status-colors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusDot } from "@/components/atoms/status-dot";
import { useSaveColumns } from "@/hooks/use-save-columns";
import {
  tasksLabel,
  LimitDialog,
  NewColumnDialog,
  DeleteColumnDialog,
} from "@/components/organisms/board/column-dialogs";
import { newColumn } from "@/components/organisms/board/add-column";

const CATEGORIES: { value: StatusCategory; label: string; hint?: string }[] = [
  { value: "TODO", label: "A fazer" },
  { value: "IN_PROGRESS", label: "Em andamento" },
  { value: "DONE", label: "Concluído", hint: "conta como feito" },
];

/** Cabeçalho da coluna: cor, nome (renomeia no lugar), contagem com o limite e o menu. */
export function ColumnHeader({
  projectId,
  statuses,
  status,
  count,
  total,
  canManage,
  onCollapse,
  addTask,
}: {
  projectId: string;
  statuses: StatusDTO[];
  status: StatusDTO;
  /** Tarefas visíveis com os filtros. */
  count: number;
  /** Todas as tarefas da coluna (o limite conta todas). */
  total: number;
  canManage: boolean;
  onCollapse: () => void;
  addTask: React.ReactNode;
}) {
  const { save, pending } = useSaveColumns(projectId);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(status.name);
  const [limitOpen, setLimitOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const index = statuses.findIndex((s) => s.id === status.id);
  const over = status.wipLimit !== null && total > status.wipLimit;
  const patch = (changes: Partial<StatusDTO>) =>
    save(statuses.map((s) => (s.id === status.id ? { ...s, ...changes } : s)));
  const move = (delta: number) => {
    const next = [...statuses];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item!);
    save(next);
  };

  function finishRename() {
    setRenaming(false);
    const trimmed = name.trim();
    if (trimmed && trimmed !== status.name) patch({ name: trimmed });
    else setName(status.name);
  }

  return (
    <div className="flex flex-col gap-1 px-1">
      {/* o título da coluna sublinhado a caneta; acima do limite WIP, o traço fica vermelho */}
      <div
        className={cn(
          "flex items-center gap-2 border-b-2 pb-1.5",
          over ? "border-destructive" : "border-foreground"
        )}
      >
        <StatusDot status={status} />
        {renaming ? (
          <Input
            autoFocus
            aria-label={`Novo nome da coluna ${status.name}`}
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            onBlur={finishRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") {
                setName(status.name);
                setRenaming(false);
              }
            }}
            className="h-7 min-w-0 flex-1 px-1.5 text-sm font-semibold"
          />
        ) : (
          <h2
            id={`col-${status.id}`}
            className="flex min-w-0 items-center gap-2 font-heading text-[15px] font-bold"
          >
            <span className="line-clamp-2 break-words" title={status.name}>
              {status.name}
            </span>
            <span
              className={
                over
                  ? "rounded-md border border-destructive-border bg-destructive/10 px-1.5 text-xs font-medium text-destructive-text tabular-nums"
                  : "font-medium text-muted-foreground tabular-nums"
              }
            >
              {count}
              {status.wipLimit !== null && `/${status.wipLimit}`}
              {over && <span className="sr-only">, acima do limite</span>}
            </span>
          </h2>
        )}
        <span className="ml-auto flex shrink-0 items-center">
          {addTask}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Opções da coluna ${status.name}`}
                disabled={pending}
              >
                <Ellipsis aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              {canManage && (
                <>
                  <DropdownMenuItem onSelect={() => setRenaming(true)}>
                    <Pencil aria-hidden="true" />
                    Renomear
                  </DropdownMenuItem>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <Palette aria-hidden="true" />
                      Cor
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      <DropdownMenuRadioGroup
                        value={status.color ?? "auto"}
                        onValueChange={(v) => patch({ color: v === "auto" ? null : (v as StatusColor) })}
                      >
                        <DropdownMenuRadioItem value="auto">Automática (pelo tipo)</DropdownMenuRadioItem>
                        {STATUS_COLOR_KEYS.map((c) => (
                          <DropdownMenuRadioItem key={c} value={c}>
                            <span
                              className="size-3 rounded-full"
                              style={{ background: STATUS_COLORS[c].hex }}
                              aria-hidden="true"
                            />
                            {STATUS_COLORS[c].label}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuItem onSelect={() => setLimitOpen(true)}>
                    <Gauge aria-hidden="true" />
                    Limite de tarefas…
                    {status.wipLimit !== null && (
                      <span className="ml-auto text-xs text-muted-foreground">{status.wipLimit}</span>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <Shapes aria-hidden="true" />
                      Tipo da coluna
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      <DropdownMenuRadioGroup
                        value={status.category}
                        onValueChange={(v) => patch({ category: v as StatusCategory })}
                      >
                        {CATEGORIES.map((c) => (
                          <DropdownMenuRadioItem key={c.value} value={c.value}>
                            {c.label}
                            {c.hint && (
                              <span className="ml-auto pl-3 text-xs text-muted-foreground">{c.hint}</span>
                            )}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled={index === 0} onSelect={() => move(-1)}>
                    <ArrowLeft aria-hidden="true" />
                    Mover para a esquerda
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={index === statuses.length - 1} onSelect={() => move(1)}>
                    <ArrowRight aria-hidden="true" />
                    Mover para a direita
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setAddOpen(true)}>
                    <Plus aria-hidden="true" />
                    Adicionar coluna à direita
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuItem onSelect={onCollapse}>
                <PanelLeftClose aria-hidden="true" />
                Recolher coluna
              </DropdownMenuItem>
              {canManage && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
                    <Trash2 aria-hidden="true" />
                    Excluir coluna…
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </span>
      </div>
      {over && (
        <p className="text-xs text-destructive-text">Acima do limite de {tasksLabel(status.wipLimit!)}</p>
      )}

      {canManage && (
        <>
          <LimitDialog
            key={`limit-${status.wipLimit}-${limitOpen}`}
            open={limitOpen}
            onOpenChange={setLimitOpen}
            status={status}
            pending={pending}
            onSave={(wipLimit) => patch({ wipLimit })}
          />
          <NewColumnDialog
            open={addOpen}
            onOpenChange={setAddOpen}
            pending={pending}
            onSave={(columnName) => {
              const next = [...statuses];
              next.splice(index + 1, 0, newColumn(columnName));
              save(next, { done: () => setAddOpen(false) });
            }}
          />
          <DeleteColumnDialog
            key={`delete-${statuses.map((s) => s.id).join()}`}
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            statuses={statuses}
            status={status}
            taskCount={total}
            onDelete={(targetId) =>
              save(
                statuses.filter((s) => s.id !== status.id),
                { moveTasksTo: targetId ? { [status.id]: targetId } : undefined }
              )
            }
          />
        </>
      )}
    </div>
  );
}
