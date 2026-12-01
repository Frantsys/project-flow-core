import { statusHex } from "@/lib/status-colors";
import { cn } from "@/lib/utils";
import type { StatusDTO } from "@/server/db/types";

/** Bolinha com a cor da coluna; decorativa (o nome do status sempre vem ao lado). */
export function StatusDot({
  status,
  className,
}: {
  status: Pick<StatusDTO, "color" | "category">;
  className?: string;
}) {
  return (
    <span
      className={cn("size-2.5 shrink-0 rounded-full", className)}
      style={{ background: statusHex(status) }}
      aria-hidden="true"
    />
  );
}
