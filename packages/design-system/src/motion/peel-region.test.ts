import { describe, expect, it } from "vitest";
import { peelRegion } from "./peel-region";

const mesh = (...points: number[][]) =>
  new Float32Array(points.flatMap((point) => [...point, 0, 0, 1, 0, 0]));

describe("peelRegion", () => {
  it("allocates a small region around the note rather than the viewport", () => {
    const region = peelRegion(
      mesh([0, 0, 0], [200, 120, 0]),
      200,
      120,
      400,
      150,
      1440,
      900,
    );
    expect(region).toEqual({ left: 364, top: 114, width: 320, height: 192 });
  });

  it("includes the perspective projection and cast shadow of a lifted vertex", () => {
    const region = peelRegion(
      mesh([200, 120, 320]),
      200,
      120,
      400,
      150,
      1440,
      900,
    );
    expect(region).not.toBeNull();
    if (!region) return;
    expect(region.left + region.width).toBeGreaterThanOrEqual(700);
    expect(region.top + region.height).toBeGreaterThanOrEqual(466);
  });

  it("skips entirely offscreen notes and clips a visible region to the viewport", () => {
    const vertices = mesh([0, 0, 0], [200, 120, 0]);
    expect(peelRegion(vertices, 200, 120, -500, 150, 1440, 900)).toBeNull();
    const region = peelRegion(vertices, 200, 120, 1320, 850, 1440, 900);
    expect(region).not.toBeNull();
    if (!region) return;
    expect(region.left + region.width).toBe(1440);
    expect(region.top + region.height).toBe(900);
  });
});
