/**
 * Cor fixa de cada pessoa, a mesma em todo o app (avatar, responsável, faixas do quadro). Sai do
 * nome, então não precisa ser guardada; todas levam texto branco com contraste AA nos dois temas.
 */
export const PERSON_COLORS = [
  "#c2410c",
  "#be185d",
  "#6d28d9",
  "#0f766e",
  "#1d4ed8",
  "#9a3412",
  "#15803d",
  "#9f1239",
  "#4338ca",
  "#0e7490",
] as const;

export function personColor(name: string): string | null {
  const key = name.trim().toLowerCase();
  if (!key || key === "?") return null; // pessoa desconhecida: fica no cinza neutro
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return PERSON_COLORS[h % PERSON_COLORS.length]!;
}
