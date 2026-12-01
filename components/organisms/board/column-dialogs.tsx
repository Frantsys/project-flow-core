"use client";

import { useState } from "react";
import type { StatusDTO } from "@/server/db/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusDot } from "@/components/atoms/status-dot";

export const tasksLabel = (n: number) => (n === 1 ? "1 tarefa" : `${n} tarefas`);

export function LimitDialog({
  open,
  onOpenChange,
  status,
  pending,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  status: StatusDTO;
  pending: boolean;
  onSave: (limit: number | null) => void;
}) {
  const [value, setValue] = useState(status.wipLimit?.toString() ?? "");
  const n = Number(value);
  const invalid = value.trim() !== "" && (!Number.isInteger(n) || n < 1 || n > 999);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (invalid) return;
            onSave(value.trim() === "" ? null : n);
            onOpenChange(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>Limite de “{status.name}”</DialogTitle>
            <DialogDescription>
              Com mais tarefas do que o limite, a coluna fica em vermelho. Mover continua permitido.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`wip-${status.id}`} className="text-sm font-medium">
              Máximo de tarefas
            </label>
            <Input
              id={`wip-${status.id}`}
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              value={value}
              placeholder="Sem limite"
              aria-invalid={invalid}
              aria-describedby={`wip-help-${status.id}`}
              onChange={(e) => setValue(e.target.value)}
              className="max-w-32"
            />
            <p
              id={`wip-help-${status.id}`}
              className={invalid ? "text-xs text-destructive-text" : "text-xs text-muted-foreground"}
            >
              {invalid ? "Use um número inteiro de 1 a 999." : "Deixe vazio para não ter limite."}
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={invalid || pending}>
              Salvar limite
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function NewColumnDialog({
  open,
  onOpenChange,
  pending,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pending: boolean;
  onSave: (name: string) => void;
}) {
  const [name, setName] = useState("");
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setName("");
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) onSave(name.trim());
          }}
        >
          <DialogHeader>
            <DialogTitle>Nova coluna</DialogTitle>
            <DialogDescription>
              Entra como “Em andamento”; o tipo e a cor mudam no menu da coluna.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="new-column-name" className="text-sm font-medium">
              Nome
            </label>
            <Input
              id="new-column-name"
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!name.trim() || pending}>
              Adicionar coluna
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteColumnDialog({
  open,
  onOpenChange,
  statuses,
  status,
  taskCount,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  statuses: StatusDTO[];
  status: StatusDTO;
  taskCount: number;
  onDelete: (targetId: string | null) => void;
}) {
  const others = statuses.filter((s) => s.id !== status.id);
  const fallback = others.find((s) => s.category === status.category) ?? others[0];
  const [target, setTarget] = useState(fallback?.id ?? "");
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir a coluna “{status.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {taskCount === 0
              ? "A coluna está vazia."
              : `As ${tasksLabel(taskCount)} dela vão para outra coluna. Nenhuma tarefa é excluída.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {taskCount > 0 && (
          <div className="flex flex-col gap-1.5">
            <span id={`move-to-${status.id}`} className="text-sm font-medium">
              Mover as tarefas para
            </span>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger aria-labelledby={`move-to-${status.id}`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {others.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    <StatusDot status={s} />
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => onDelete(taskCount > 0 ? target : null)}>
            Excluir coluna
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
