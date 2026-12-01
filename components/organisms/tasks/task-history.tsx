import { describeHistory, timeAgo } from "@/lib/history-format";
import type { TaskDetailDTO } from "@/server/db/types";

/** Linha do tempo das alterações da tarefa. */
export function TaskHistory({ history }: { history: TaskDetailDTO["history"] }) {
  return (
    <section className="flex flex-col gap-2" aria-labelledby="sec-history">
      <h3 id="sec-history" className="text-sm font-semibold">
        Histórico
      </h3>
      {history.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">Nenhuma alteração registrada.</p>
      ) : (
        <ul className="flex flex-col gap-1.5 text-[13px] text-muted-foreground">
          {history.map((h) => (
            <li key={h.id}>
              <span className="font-medium text-text-secondary">{h.user?.name ?? "Alguém"}</span>{" "}
              {describeHistory(h)} esta tarefa · {timeAgo(h.createdAt)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
