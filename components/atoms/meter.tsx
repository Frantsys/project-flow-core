export const pct = (value: number, total: number) => (total ? Math.round((value / total) * 100) : 0);

/**
 * Uma razão contra o total (progresso da sprint). `caption` troca o texto visível à esquerda
 * (o `label` continua sendo o nome acessível da barra).
 */
export function Meter({
  value,
  total,
  label,
  caption,
}: {
  value: number;
  total: number;
  label: string;
  caption?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-text-secondary">{caption ?? label}</span>
        <span className="font-medium tabular-nums">
          {value} de {total} ({pct(value, total)}%)
        </span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={value}
        className="h-2.5 overflow-hidden rounded-sm bg-muted"
      >
        <div className="h-full rounded-r-sm bg-chart-1" style={{ width: `${pct(value, total)}%` }} />
      </div>
    </div>
  );
}
