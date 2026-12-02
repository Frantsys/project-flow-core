"use client";

import Link from "next/link";
import { GripVertical, UserRound } from "lucide-react";
import { pointsLabel, shortDate, todayInBrazil } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { StatusDTO, TaskDTO } from "@/server/db/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { UserAvatar } from "@/components/atoms/user-avatar";
import { TaskTypeIndicator } from "@/components/atoms/task-type-indicator";
import { TaskStatusMenu } from "@/components/molecules/task-status-menu";
import { TagChip } from "@/components/atoms/tag-chip";
import { PriorityBadge } from "@/components/atoms/priority-badge";

export type TaskCardProps = {
  task: TaskDTO;
  statuses: StatusDTO[];
  href: string;
  now: Date;
  disabled: boolean;
};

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

  return (
    <Card
      {...rest}
      size="sm"
      className={cn(
        "relative touch-manipulation rounded-[10px] shadow-xs transition-[translate,box-shadow,border-color] duration-150 hover:-translate-y-px hover:border-border-strong hover:shadow-sm has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className
      )}
    >
      <CardHeader className="flex items-center gap-2">
        {!disabled && (
          // só visual: indica que o card pode ser arrastado
          <GripVertical
            className="-ml-1 size-4 shrink-0 cursor-grab text-muted-foreground"
            aria-hidden="true"
          />
        )}
        <TaskTypeIndicator type={task.type} />
        <span className="font-mono text-xs font-medium text-text-secondary">{task.code}</span>
        <PriorityBadge priority={task.priority} className="ml-auto" />
        <div className="relative z-10">
          <TaskStatusMenu
            taskId={task.id}
            taskCode={task.code}
            statusId={task.statusId}
            statuses={statuses}
            canReorder={!disabled}
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5">
        <CardTitle className="line-clamp-3 text-sm leading-snug font-medium">
          {/* o link cobre o card inteiro (after:inset-0); alça e menu ficam por cima com z-10 */}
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
          <ul className="flex flex-wrap gap-1" aria-label="Etiquetas">
            {task.tags.map((tag) => (
              <li key={tag}>
                <TagChip tag={tag} />
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          {task.storyPoints !== null && (
            <Badge variant="outline" className="h-5 px-1.5">
              {pointsLabel(task.storyPoints)}
            </Badge>
          )}
          {due && (
            <span className={cn((overdue || due === "hoje") && "font-medium text-destructive-text")}>
              {due}
            </span>
          )}
          {task.sprint && <span className="truncate">{task.sprint.name}</span>}
          {task.assignee ? (
            <UserAvatar name={task.assignee.name} image={task.assignee.image} size="sm" className="ml-auto" />
          ) : (
            <Avatar className="ml-auto size-6" title="Sem responsável">
              <AvatarFallback className="bg-avatar text-badge-foreground">
                <UserRound className="size-3.5" aria-label="Sem responsável" />
              </AvatarFallback>
            </Avatar>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
