import { describe, expect, it } from "vitest";
import { buildAnchors, mapScroll } from "@/lib/scroll-sync";

describe("rolagem sincronizada", () => {
  const anchors = buildAnchors(
    [
      { a: 100, b: 300 },
      { a: 150, b: 250 }, // mais abaixo no texto, mas acima na visualização: some
      { a: 200, b: 500 },
    ],
    400,
    1000
  );

  it("começa e termina nas pontas dos dois painéis e descarta âncora fora de ordem", () => {
    expect(anchors).toEqual([
      { a: 0, b: 0 },
      { a: 100, b: 300 },
      { a: 200, b: 500 },
      { a: 400, b: 1000 },
    ]);
  });

  it("interpola nos dois sentidos", () => {
    expect(mapScroll(anchors, 50, "a")).toBe(150);
    expect(mapScroll(anchors, 100, "a")).toBe(300);
    expect(mapScroll(anchors, 300, "a")).toBe(750);
    expect(mapScroll(anchors, 400, "b")).toBe(150);
    expect(mapScroll(anchors, 2000, "a")).toBe(1000);
  });
});
