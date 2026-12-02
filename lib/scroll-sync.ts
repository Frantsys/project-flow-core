/** Mesmo trecho nos dois painéis: altura no texto (`a`) e na visualização (`b`). */
export interface Anchor {
  a: number;
  b: number;
}

/**
 * Pares de âncoras em ordem e crescentes nos dois lados, com o começo e o fim de cada painel.
 * Âncora fora de ordem (bloco que a quebra de linha deixou mais alto) é descartada.
 */
export function buildAnchors(pairs: Anchor[], maxA: number, maxB: number): Anchor[] {
  const out: Anchor[] = [{ a: 0, b: 0 }];
  for (const p of [...pairs].sort((x, y) => x.a - y.a)) {
    const last = out.at(-1)!;
    if (p.a > last.a && p.b > last.b && p.a < maxA && p.b < maxB) out.push(p);
  }
  out.push({ a: Math.max(maxA, out.at(-1)!.a + 1), b: Math.max(maxB, out.at(-1)!.b + 1) });
  return out;
}

/** Posição no outro painel: interpola entre as duas âncoras em volta de `y`. */
export function mapScroll(anchors: Anchor[], y: number, from: "a" | "b"): number {
  const to = from === "a" ? "b" : "a";
  let i = 1;
  while (i < anchors.length - 1 && anchors[i]![from] <= y) i++;
  const lo = anchors[i - 1]!;
  const hi = anchors[i]!;
  const t = (y - lo[from]) / (hi[from] - lo[from] || 1);
  return lo[to] + Math.min(1, Math.max(0, t)) * (hi[to] - lo[to]);
}
