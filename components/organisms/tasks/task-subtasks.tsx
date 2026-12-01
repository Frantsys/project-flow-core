"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { addSubtaskAction, deleteSubtaskAction, toggleSubtaskAction } from "@/server/actions/task.actions";
import type { TaskDetailDTO } from "@/server/db/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { AiSubtaskSuggestions } from "@/components/organisms/tasks/task-ai";

type ActionResultLike = { success: true } | { success: false; error: string };

/** Lista de subtarefas com progresso, marcar/remover e adicionar (à mão ou sugeridas pela IA). */
export function TaskSubtasks({
  task,
  aiEnabled,
  pending,
  run,
}: {
  task: Pick<TaskDetailDTO, "id" | "subtasks">;
  aiEnabled: boolean;
  pending: boolean;
  /** Roda a action no painel (erro vira toast, sucesso atualiza os dados). */
  run: (action: () => Promise<ActionResultLike>, onSuccess?: () => void) => void;
}) {
  const [newSubtask, setNewSubtask] = useState("");
  const doneCount = task.subtasks.filter((s) => s.isCompleted).length;

  return (
    <section className="flex flex-col gap-2.5" aria-labelledby="sec-subtasks">
      <h3 id="sec-subtasks" className="text-sm font-semibold">
        Subtarefas{" "}
        <span className="font-medium text-muted-foreground">
          {doneCount}/{task.subtasks.length}
        </span>
      </h3>
      {task.subtasks.length > 0 && (
        <div
          className="h-1.5 overflow-hidden rounded-full bg-secondary"
          role="progressbar"
          aria-label="Subtarefas concluídas"
          aria-valuenow={doneCount}
          aria-valuemin={0}
          aria-valuemax={task.subtasks.length}
        >
          <div
            className="h-full origin-left bg-primary transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${doneCount / task.subtasks.length})` }}
          />
        </div>
      )}
      <ul className="flex flex-col">
        {task.subtasks.map((s) => (
          <li key={s.id} className="group flex min-h-9 items-center gap-2.5">
            <Checkbox
              id={`sub-${s.id}`}
              checked={s.isCompleted}
              onCheckedChange={() => run(() => toggleSubtaskAction({ taskId: task.id, subtaskId: s.id }))}
            />
            <label
              htmlFor={`sub-${s.id}`}
              className={
                s.isCompleted ? "flex-1 text-sm text-muted-foreground line-through" : "flex-1 text-sm"
              }
            >
              {s.title}
            </label>
            {s.generatedByAi && <Badge variant="muted">IA</Badge>}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remover subtarefa ${s.title}`}
              className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
              onClick={() => run(() => deleteSubtaskAction({ taskId: task.id, subtaskId: s.id }))}
            >
              <X aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!newSubtask.trim()) return;
          run(
            () => addSubtaskAction({ taskId: task.id, title: newSubtask }),
            () => setNewSubtask("")
          );
        }}
      >
        <label htmlFor="new-subtask" className="sr-only">
          Nova subtarefa
        </label>
        <Input
          id="new-subtask"
          value={newSubtask}
          onChange={(e) => setNewSubtask(e.target.value)}
          placeholder="Adicionar subtarefa"
        />
        <Button type="submit" variant="outline" disabled={!newSubtask.trim() || pending}>
          Adicionar
        </Button>
      </form>
      {aiEnabled && <AiSubtaskSuggestions taskId={task.id} />}
    </section>
  );
}
