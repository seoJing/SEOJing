import { describe, expect, it } from "vitest";
import { exitEdge, returnOffset } from "./peel-flight";

const viewport = { left: -100, top: -150, right: 400, bottom: 350 };
const mesh = (x: number, y: number) =>
  new Float32Array([x, y, 0, 0, 0, 1, 0, 0, x + 100, y + 80, 0, 0, 0, 1, 1, 1]);

describe("peel flight", () => {
  it("keeps partially visible paper alive", () => {
    expect(exitEdge(mesh(390, 0), 100, 80, viewport)).toBeNull();
    expect(exitEdge(mesh(0, 340), 100, 80, viewport)).toBeNull();
  });

  it.each([
    ["left", -250, 0],
    ["right", 410, 0],
    ["top", 0, -250],
    ["bottom", 0, 360],
  ] as const)(
    "remembers the %s edge and starts the replacement beyond it",
    (edge, x, y) => {
      expect(exitEdge(mesh(x, y), 100, 80, viewport)).toBe(edge);
      const start = returnOffset(edge, 100, 80, viewport);
      expect(exitEdge(mesh(start.x, start.y), 100, 80, viewport)).toBe(edge);
    },
  );
});
