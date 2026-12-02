"use client";

import Link from "next/link";
import { GripVertical, UserRound } from "lucide-react";
import { pointsLabel, shortDate, todayInBrazil, typeLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { StatusDTO, TaskDTO, TaskType } from "@/server/db/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { UserAvatar } from "@/components/atoms/user-avatar";
import { VoteDots } from "@/components/atoms/vote-dots";
import { TaskStatusMenu } from "@/components/molecules/task-status-menu";

export type TaskCardProps = {
  task: TaskDTO;
  statuses: StatusDTO[];
  href: string;
  now: Date;
  disabled: boolean;
};

/** A cor da nota é o tipo da tarefa; o texto sobre ela é sempre a tinta, nos dois temas. */
const NOTE: Record<TaskType, string> = {
  TASK: "bg-note-task",
  BUG: "bg-note-bug",
  STORY: "bg-note-story",
};

/**
 * Tarefa como nota da parede da retro: cor chapada pelo tipo, sem borda nem sombra de papel. A
 * prioridade são pontos de votação; concluída, ganha o carimbo FEITO. Ao arrastar, a cópia que segue
 * o cursor inclina e descola (DragOverlay no quadro).
 */
export function TaskCard({
  task,
  statuses,
  href,
  now,
  disabled,
  className,
  ...rest
}: TaskCardProps & Omit<React.ComponentProps<typeof Card>, "children">) {
  const due = task.dueDate ? shortDate(task.dueDate, now) : null;
  const overdue = task.dueDate ? task.dueDate.slice(0, 10) < todayInBrazil(now) : false;
  const done = statuses.find((s) => s.id === task.statusId)?.category === "DONE";

  return (
    <Card
      {...rest}
      size="sm"
      className={cn(
        "relative touch-manipulation gap-2 rounded-[3px] border-0 py-3 text-note-ink shadow-none ring-0 transition-[translate] duration-150 hover:-translate-y-0.5 has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        NOTE[task.type],
        className
      )}
    >
      <CardHeader className="flex items-center gap-1.5 px-3">
        {!disabled && (
          // só visual: indica que a nota pode ser arrastada
          <GripVertical className="-ml-1 size-4 shrink-0 cursor-grab opacity-60" aria-hidden="true" />
        )}
        <span className="text-[11px] font-semibold tracking-wide uppercase opacity-80">
          <span className="font-mono">{task.code}</span> · {typeLabel[task.type]}
        </span>
        <VoteDots priority={task.priority} className="ml-auto" />
        {/* o menu fica na tinta da nota, não nas cores da interface (no escuro elas são claras) */}
        <div className="relative z-10 -mr-1 [&_button]:hover:bg-note-ink/10 [&_button]:hover:text-note-ink [&_button]:aria-expanded:bg-note-ink/10 [&_button]:aria-expanded:text-note-ink">
          <TaskStatusMenu
            taskId={task.id}
            taskCode={task.code}
            statusId={task.statusId}
            statuses={statuses}
            canReorder={!disabled}
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 px-3">
        <CardTitle className="line-clamp-3 font-heading text-[15px] leading-snug font-bold">
          {/* o link cobre a nota inteira (after:inset-0); alça e menu ficam por cima com z-10 */}
          <Link
            href={href}
            scroll={false}
            draggable={false}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {task.title}
          </Link>
        </CardTitle>
        {task.tags.length > 0 && (
          // etiquetas a caneta: contorno da tinta, sem disputar cor com a nota
          <ul className="flex flex-wrap gap-1" aria-label="Etiquetas">
            {task.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-[3px] border border-note-ink/30 px-1.5 text-[11px] leading-[18px] font-medium"
              >
                {tag}
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center gap-2 text-xs font-medium">
          {task.storyPoints !== null && (
            <span className="rounded-[3px] bg-note-ink/10 px-1.5 leading-5 tabular-nums">
              {pointsLabel(task.storyPoints)}
            </span>
          )}
          {due &&
            (overdue || due === "hoje" ? (
              // placa invertida: legível em qualquer cor de nota (vermelho sumiria no rosa)
              <span className="rounded-[3px] bg-note-ink px-1.5 leading-5 text-white">
                {overdue ? `atrasada · ${due}` : due}
              </span>
            ) : (
              <span className="opacity-80">{due}</span>
            ))}
          {task.sprint && <span className="truncate opacity-80">{task.sprint.name}</span>}
          {done && (
            // concluída não some: fica carimbada (a carteira de bilhetes da direção), na linha de baixo
            // para nunca cobrir o título
            <span className="ml-auto shrink-0 -rotate-6 border-2 border-note-done px-1 font-heading text-[11px] leading-4 font-extrabold tracking-widest text-note-done uppercase">
              Feito
            </span>
          )}
          {task.assignee ? (
            <UserAvatar
              name={task.assignee.name}
              image={task.assignee.image}
              size="sm"
              className={done ? "shrink-0" : "ml-auto shrink-0"}
            />
          ) : (
            <Avatar className={cn("size-6 shrink-0", !done && "ml-auto")} title="Sem responsável">
              <AvatarFallback className="border border-dashed border-note-ink/40 bg-transparent text-note-ink">
                <UserRound className="size-3.5" aria-label="Sem responsável" />
              </AvatarFallback>
            </Avatar>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
