import { expect, it } from "vitest";
import { PeelGL } from "./peel-gl";
import { PeelSim } from "./peel-sim";

const size = { w: 100, h: 100, nx: 4, ny: 4 };

it("does not apply the previous drag's velocity on an immediate second release", () => {
  const a = new PeelSim(size);
  const b = new PeelSim(size);
  for (const sim of [a, b]) {
    sim.grab(100, 100);
    sim.pull(10, 5);
    sim.step(1 / 60);
    sim.release();
  }
  a.grab(100, 100);
  a.release();
  a.step(1 / 60);
  b.step(1 / 60);
  expect(a.px).toEqual(b.px);
  expect(a.py).toEqual(b.py);
  expect(a.pz).toEqual(b.pz);
});

it("unpins the previous particle when a second grab replaces it", () => {
  const sim = new PeelSim(size);
  const left = sim.n - size.nx;
  const right = sim.n - 1;
  sim.grab(0, 100);
  expect(sim["inv"][left]).toBe(0);
  sim.grab(100, 100);
  expect(sim["inv"][left]).toBe(1);
  expect(sim["inv"][right]).toBe(0);
  sim.release();
  expect(sim["inv"].every((weight) => weight === 1)).toBe(true);
});

it("leaves an unglued row to grab on a two-row grid", () => {
  const sim = new PeelSim({ ...size, ny: 2, glueFrac: 1 });
  sim.grab(100, 100);
  sim.pull(10, 5);
  sim.step(1 / 60);
  expect(sim.pz[sim.n - 1]).toBeGreaterThan(0);
});

it("restores the flat rest shape when the note fully reattaches during a second grab", () => {
  const sim = new PeelSim(size);
  // Reproduce the attachment state transitions without timing the solver.
  sim["glued"][0] = 0;
  sim.pz[0] = 20;
  sim.release();
  expect(sim["cr"]).not.toEqual(sim["cr0"]);

  sim.grab(100, 100);
  sim["glued"][0] = 1;
  sim.release();
  expect(sim["cr"]).toEqual(sim["cr0"]);
});

it("resets the return ramp when starting a new restick", () => {
  const sim = new PeelSim(size);
  sim.release();
  sim.step(0.1);
  expect(sim["tRet"]).toBeGreaterThan(0);
  sim.restick();
  expect(sim["tRet"]).toBe(0);
});

it("rejects unsupported grids before using 16-bit indices", () => {
  expect(() => new PeelSim({ ...size, nx: 257, ny: 256 })).toThrow(RangeError);
  const canvas = document.createElement("canvas");
  expect(
    () => new PeelGL(canvas, canvas, 100, 100, 100, 100, 1, 257, 256, 0.16),
  ).toThrow(RangeError);
});
