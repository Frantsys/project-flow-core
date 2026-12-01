"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { StatusDTO } from "@/server/db/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSaveColumns } from "@/hooks/use-save-columns";

/** Coluna nova entra como "em andamento", que é o caso mais comum entre A fazer e Concluído. */
export const newColumn = (name: string): StatusDTO => ({
  id: "",
  name,
  category: "IN_PROGRESS",
  color: null,
  wipLimit: null,
});

/** Fim do quadro: criar coluna digitando o nome (só admin e dono). */
export function AddColumn({ projectId, statuses }: { projectId: string; statuses: StatusDTO[] }) {
  const { save, pending } = useSaveColumns(projectId);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const close = () => {
    setEditing(false);
    setName("");
  };

  if (!editing) {
    return (
      <Button
        variant="ghost"
        className="h-11 w-[220px] shrink-0 justify-start border border-dashed border-border-strong text-muted-foreground"
        onClick={() => setEditing(true)}
      >
        <Plus aria-hidden="true" />
        Nova coluna
      </Button>
    );
  }
  return (
    <form
      className="flex w-[240px] shrink-0 flex-col gap-2 rounded-xl border border-dashed border-border-strong p-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (trimmed) save([...statuses, newColumn(trimmed)], { done: close });
      }}
    >
      <label htmlFor="board-new-column" className="px-0.5 text-xs text-muted-foreground">
        Nova coluna
      </label>
      <Input
        id="board-new-column"
        autoFocus
        value={name}
        maxLength={40}
        placeholder="Ex.: Aguardando cliente"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && close()}
      />
      <div className="flex gap-1.5">
        <Button type="submit" size="sm" disabled={!name.trim() || pending}>
          Adicionar
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={close}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
