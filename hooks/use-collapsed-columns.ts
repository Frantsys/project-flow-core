"use client";

import { useMemo } from "react";
import { useUiStore } from "@/store/ui-store";

export const NONE: string[] = [];

/** Colunas recolhidas deste projeto (store/ui-store.ts, guardadas no navegador da pessoa). */
export function useCollapsedColumns(projectId: string) {
  const ids = useUiStore((s) => s.collapsedColumns[projectId] ?? NONE);
  const toggleColumn = useUiStore((s) => s.toggleColumn);
  const collapsed = useMemo(() => new Set(ids), [ids]);
  return { collapsed, toggle: (id: string) => toggleColumn(projectId, id) };
}
