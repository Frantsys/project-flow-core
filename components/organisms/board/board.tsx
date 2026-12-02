"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { moveTaskAction, updateTaskAction } from "@/server/actions/task.actions";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { filterTasks, hasFilters, parseTaskFilters } from "@/lib/task-filters";
import { laneChange, lanesFor, parseGroupBy } from "@/lib/board-lanes";
import { cn } from "@/lib/utils";
import type { StatusDTO, TaskDTO } from "@/server/db/types";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/atoms/user-avatar";
import { CreateTaskDialog } from "@/components/organisms/projects/create-task-dialog";
import { ColumnHeader } from "@/components/organisms/board/column-header";
import { AddColumn } from "@/components/organisms/board/add-column";
import { useCollapsedColumns } from "@/hooks/use-collapsed-columns";
import { type TaskCardProps, TaskCard } from "@/components/molecules/task-card";
import { type Columns, keyOf, statusOf, laneOfKey, group } from "@/lib/board-columns";
import { DroppableCollapsed, LaneStrip, Column } from "@/components/organisms/board/board-column";

interface BoardProps {
  projectId: string;
  statuses: StatusDTO[];
  tasks: TaskDTO[];
  currentUserId: string;
  /** Prefixo do link das tarefas: /w/slug/projects/KEY/tasks */
  taskHref: string;
  now: string;
  /** Admin e dono: adicionam, renomeiam, movem e excluem colunas. */
  canManageColumns?: boolean;
}

/**
 * Quadro kanban com arrastar e soltar (mouse ou toque). A mudança aparece na hora e volta ao
 * estado anterior se o servidor recusar. Com filtros ativos o arraste fica desligado, porque a
 * posição entre tarefas escondidas seria ambígua. Com ?group= o quadro vira faixas; soltar em
 * outra faixa troca o responsável, a prioridade ou o tipo.
 */
export function Board({
  projectId,
  statuses,
  tasks,
  currentUserId,
  taskHref,
  now,
  canManageColumns = false,
}: BoardProps) {
  const { collapsed, toggle } = useCollapsedColumns(projectId);
  const router = useRouter();
  const params = useSearchParams();
  const filters = parseTaskFilters((k) => params.get(k));
  const filtering = hasFilters(filters);
  const groupBy = parseGroupBy(params.get("group"));
  const [closedLanes, setClosedLanes] = useState<Set<string>>(new Set());

  // estado local para o movimento otimista; volta a seguir o servidor quando os dados mudam
  const [source, setSource] = useState({ tasks, statuses, groupBy });
  const [columns, setColumns] = useState(() => group(statuses, tasks, groupBy));
  const [snapshot, setSnapshot] = useState<Columns | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
  if (source.tasks !== tasks || source.statuses !== statuses || source.groupBy !== groupBy) {
    setSource({ tasks, statuses, groupBy });
    setColumns(group(statuses, tasks, groupBy));
  }
  const lanes = groupBy ? lanesFor(tasks, groupBy) : [];

  const containerOf = (id: UniqueIdentifier) =>
    id in columns ? String(id) : Object.keys(columns).find((c) => columns[c]!.some((t) => t.id === id));

  // sem tempo real: busca de novo ao voltar para a aba, mas nunca no meio de um arraste ou gravação
  useRefreshOnFocus(!snapshot && !saving);

  const sensors = useSensors(
    // 6 px antes de começar: um clique simples continua abrindo a tarefa
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
    // sem KeyboardSensor: com a página ou o quadro rolando, o sensor de teclado do dnd-kit rola em
    // vez de mover. Pelo teclado, o menu "Mover para…" de cada card troca a coluna e a posição.
  );
  const taskById = (id: UniqueIdentifier) => tasks.find((t) => t.id === id);
  const placeName = (key?: string) => {
    if (!key) return "";
    const status = statuses.find((s) => s.id === statusOf(key))?.name ?? "";
    const lane = lanes.find((l) => l.key === laneOfKey(key));
    return lane ? `${status}, ${lane.label}` : status;
  };

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const from = containerOf(active.id);
    const to = containerOf(over.id);
    if (!from || !to || from === to) return;
    // por etiqueta não dá para trocar de faixa: só de coluna
    if (groupBy === "tag" && laneOfKey(from) !== laneOfKey(to)) return;
    // atravessou para outra coluna: move já, para a coluna de destino abrir espaço
    setColumns((cols) => {
      const moving = cols[from]!.find((t) => t.id === active.id);
      if (!moving) return cols;
      const target = cols[to]!;
      const overIndex = target.findIndex((t) => t.id === over.id);
      const index = overIndex >= 0 ? overIndex : target.length;
      return {
        ...cols,
        [from]: cols[from]!.filter((t) => t.id !== active.id),
        [to]: [...target.slice(0, index), { ...moving, statusId: statusOf(to) }, ...target.slice(index)],
      };
    });
  }

  async function onDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    const before = snapshot;
    setSnapshot(null);
    const column = over ? containerOf(over.id) : undefined;
    const original = before && Object.entries(before).find(([, ts]) => ts.some((t) => t.id === active.id));
    if (
      !before ||
      !column ||
      !original ||
      (groupBy === "tag" && laneOfKey(column) !== laneOfKey(original[0]))
    ) {
      if (before) setColumns(before);
      return;
    }

    let list = columns[column]!;
    const oldIndex = list.findIndex((t) => t.id === active.id);
    const overIndex = list.findIndex((t) => t.id === over!.id);
    if (oldIndex >= 0 && overIndex >= 0 && oldIndex !== overIndex)
      list = arrayMove(list, oldIndex, overIndex);
    setColumns({ ...columns, [column]: list });

    const index = list.findIndex((t) => t.id === active.id);
    const afterTaskId = list[index - 1]?.id ?? null;
    const originalAfter = original[1][original[1].findIndex((t) => t.id === active.id) - 1]?.id ?? null;
    if (original[0] === column && originalAfter === afterTaskId) return; // soltou onde estava

    const taskId = String(active.id);
    setSaving(true);
    const result = await moveTaskAction({ taskId, statusId: statusOf(column), afterTaskId });
    const lane = laneOfKey(column);
    const change = groupBy && lane !== laneOfKey(original[0]) ? laneChange(groupBy, lane!) : null;
    const second = result.success && change ? await updateTaskAction({ taskId, ...change }) : result;
    setSaving(false);
    if (!second.success) toast.error(second.error);
    // o movimento já gravou e só a troca de faixa falhou: o servidor manda, não o "antes" local
    if (!result.success) setColumns(before);
    else router.refresh();
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Arrastando ${taskById(active.id)?.code}.`,
    onDragOver: ({ active, over }) =>
      over ? `${taskById(active.id)?.code} sobre ${placeName(containerOf(over.id))}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `${taskById(active.id)?.code} solta em ${placeName(containerOf(over.id))}.`
        : `${taskById(active.id)?.code} voltou ao lugar.`,
    onDragCancel: ({ active }) => `Movimento cancelado. ${taskById(active.id)?.code} voltou ao lugar.`,
  };

  const nowDate = new Date(now);
  const activeTask = activeId === null ? undefined : taskById(activeId);
  const visibleIn = (key: string) => {
    const all = columns[key] ?? [];
    return filtering ? filterTasks(all, filters, currentUserId) : all;
  };
  // contagem do cabeçalho: a coluna inteira, somando as faixas
  const countOf = (statusId: string) => {
    const keys = groupBy ? lanes.map((l) => keyOf(l.key, statusId)) : [statusId];
    return {
      visible: keys.reduce((n, k) => n + visibleIn(k).length, 0),
      total: keys.reduce((n, k) => n + (columns[k]?.length ?? 0), 0),
    };
  };

  const header = (status: StatusDTO) => {
    const { visible, total } = countOf(status.id);
    return (
      <ColumnHeader
        projectId={projectId}
        statuses={statuses}
        status={status}
        count={visible}
        total={total}
        canManage={canManageColumns}
        onCollapse={() => toggle(status.id)}
        addTask={
          <CreateTaskDialog
            projectId={projectId}
            statuses={statuses}
            defaultStatusId={status.id}
            trigger={
              <Button variant="ghost" size="icon-sm" aria-label={`Nova tarefa em ${status.name}`}>
                <Plus aria-hidden="true" />
              </Button>
            }
          />
        }
      />
    );
  };

  // empty = null: célula de faixa vazia fica em branco (o aviso repetido em cada célula polui)
  const cards = (key: string, empty: string | null) => {
    const visible = visibleIn(key);
    return (
      <SortableContext items={visible.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        {visible.length === 0 ? (
          empty === null ? null : (
            <p className="rounded-[10px] border border-dashed border-border-strong p-4 text-center text-[13px] text-muted-foreground">
              {filtering ? "Nenhuma tarefa com esses filtros." : empty}
            </p>
          )
        ) : (
          visible.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              statuses={statuses}
              href={`${taskHref}/${task.code}`}
              now={nowDate}
              disabled={filtering}
            />
          ))
        )}
      </SortableContext>
    );
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: "Para mover pelo teclado, use o menu Mover para do card.",
        },
      }}
      onDragStart={({ active }) => {
        setSnapshot(columns);
        setActiveId(active.id);
      }}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setActiveId(null);
        if (snapshot) setColumns(snapshot);
        setSnapshot(null);
      }}
    >
      {/* O quadro rola na horizontal dentro do próprio container, nunca a página */}
      <div className="-mx-6 overflow-x-auto px-6 pb-2 md:-mx-8 md:px-8">
        {!groupBy ? (
          <div className="flex min-w-min items-start gap-3.5">
            {statuses.map((status) =>
              collapsed.has(status.id) ? (
                <DroppableCollapsed
                  key={status.id}
                  id={status.id}
                  status={status}
                  count={countOf(status.id).visible}
                  onExpand={() => toggle(status.id)}
                />
              ) : (
                <Column key={status.id} id={status.id} labelledBy={`col-${status.id}`}>
                  {header(status)}
                  {cards(status.id, "Nenhuma tarefa aqui. Use + para criar.")}
                </Column>
              )
            )}
            {canManageColumns && <AddColumn projectId={projectId} statuses={statuses} />}
          </div>
        ) : (
          <div className="flex min-w-min flex-col gap-3">
            {/* cabeçalhos das colunas uma vez só, em cima das faixas */}
            <div className="flex items-start gap-3.5">
              {statuses.map((status) =>
                collapsed.has(status.id) ? (
                  <Button
                    key={status.id}
                    variant="ghost"
                    size="icon-sm"
                    className="w-11 shrink-0"
                    aria-label={`Expandir a coluna ${status.name}`}
                    onClick={() => toggle(status.id)}
                  >
                    <ChevronRight aria-hidden="true" />
                  </Button>
                ) : (
                  <div key={status.id} className="w-[260px] shrink-0 px-2.5">
                    {header(status)}
                  </div>
                )
              )}
              {canManageColumns && <AddColumn projectId={projectId} statuses={statuses} />}
            </div>
            {lanes.map((lane, laneIndex) => {
              const open = !closedLanes.has(lane.key);
              const count = statuses.reduce((n, s) => n + visibleIn(keyOf(lane.key, s.id)).length, 0);
              // com filtros, faixa sem nenhuma tarefa visível some
              if (filtering && count === 0) return null;
              return (
                <section key={lane.key} aria-labelledby={`lane-${laneIndex}`} className="flex flex-col gap-2">
                  <h3 id={`lane-${laneIndex}`} className="text-sm font-semibold">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() =>
                        setClosedLanes((s) => {
                          const next = new Set(s);
                          if (next.has(lane.key)) next.delete(lane.key);
                          else next.add(lane.key);
                          return next;
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-md px-1 py-0.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <ChevronDown
                        className={cn("size-4 transition-transform", !open && "-rotate-90")}
                        aria-hidden="true"
                      />
                      {lane.person && (
                        <UserAvatar name={lane.person.name} image={lane.person.image} size="sm" />
                      )}
                      {lane.label}
                      <span className="font-medium text-muted-foreground tabular-nums">{count}</span>
                    </button>
                  </h3>
                  {open && (
                    <div className="flex items-start gap-3.5">
                      {statuses.map((status) => {
                        const key = keyOf(lane.key, status.id);
                        return collapsed.has(status.id) ? (
                          <LaneStrip key={key} id={key} label={`${status.name}, ${lane.label}`} />
                        ) : (
                          <Column key={key} id={key} label={`${status.name}, ${lane.label}`} compact>
                            {cards(key, null)}
                          </Column>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
      {/* fora do container que rola: o card arrastado não é cortado nem pula de lugar no DOM */}
      <DragOverlay>
        {activeTask && (
          <TaskCard
            task={activeTask}
            statuses={statuses}
            href={`${taskHref}/${activeTask.code}`}
            now={nowDate}
            disabled={false}
            // o gesto da parede: a nota descola, inclina e ganha sombra; com movimento reduzido, só a sombra
            className="-rotate-[2.5deg] cursor-grabbing shadow-[6px_12px_20px_rgba(21,23,43,0.24)] motion-reduce:rotate-0"
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}

function SortableTaskCard(props: TaskCardProps) {
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.task.id,
    disabled: props.disabled,
  });
  return (
    <TaskCard
      {...props}
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      // arrasta pelo card inteiro (mouse ou toque); Enter no título continua abrindo a tarefa
      onPointerDown={listeners?.onPointerDown as React.PointerEventHandler<HTMLDivElement> | undefined}
      // o card de verdade vai no DragOverlay; aqui fica só o lugar reservado
      // o lugar de onde a nota saiu fica marcado na parede, como o retângulo limpo de um post-it
      className={cn(
        isDragging &&
          "bg-transparent opacity-60 outline-2 -outline-offset-2 outline-border-strong outline-dashed [&>*]:invisible"
      )}
    />
  );
}
