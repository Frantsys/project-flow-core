import { laneOf, lanesFor, type GroupBy } from "@/lib/board-lanes";
import type { StatusDTO, TaskDTO } from "@/server/db/types";

export type Columns = Record<string, TaskDTO[]>;

// sem faixas a chave é o id do status; com faixas, "faixa::status"
export const SEP = "::";

export const keyOf = (lane: string | null, statusId: string) =>
  lane === null ? statusId : `${lane}${SEP}${statusId}`;

export const statusOf = (key: string) => key.split(SEP).at(-1)!;

export const laneOfKey = (key: string) => (key.includes(SEP) ? key.split(SEP)[0]! : null);

export function group(statuses: StatusDTO[], tasks: TaskDTO[], by: GroupBy | null): Columns {
  const lanes = by ? lanesFor(tasks, by).map((l) => l.key) : [null];
  const columns: Columns = {};
  for (const lane of lanes)
    for (const s of statuses)
      columns[keyOf(lane, s.id)] = tasks.filter(
        (t) => t.statusId === s.id && (lane === null || laneOf(t, by!) === lane)
      );
  return columns;
}
