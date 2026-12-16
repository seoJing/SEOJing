// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { drawFlip, flipLength, type FlipOptions } from "./paper-flip";

const size = 100;
const mid = flipLength(size, size) / 2;

function draw(options: Partial<FlipOptions>) {
  // JSDOM has no canvas renderer. Record the real drawing code's output.
  const paints: string[] = [];
  const canvas = {
    fillStyle: "",
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(() => paints.push(canvas.fillStyle)),
    clip: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    measureText: vi.fn((line: string) => ({ width: line.length * 10 })),
    fillText: vi.fn(),
    transform: vi.fn(),
  };
  drawFlip(canvas as unknown as CanvasRenderingContext2D, size, size, {
    mode: 0,
    v: mid,
    dir: 1,
    lines: [],
    textAlpha: 1,
    ...options,
  });
  return { canvas, paints };
}

afterEach(() => {
  document.body.replaceChildren();
});

it("clears the last frame without painting before the cover reaches the page", () => {
  const { canvas } = draw({ v: -1 });
  expect(canvas.clearRect).toHaveBeenCalledWith(0, 0, size, size);
  expect(canvas.fillRect).not.toHaveBeenCalled();
});

it.each([1, -1] as const)(
  "sweeps from the requested corner (direction %i)",
  (dir) => {
    const { canvas } = draw({ dir });
    expect(canvas.createLinearGradient).toHaveBeenCalledWith(
      expect.closeTo(50),
      expect.closeTo(50),
      expect.closeTo(50 - dir * Math.SQRT1_2 * 60),
      expect.closeTo(50 - dir * Math.SQRT1_2 * 60),
    );
    expect(canvas.clip).toHaveBeenCalledOnce();
    expect(canvas.transform).not.toHaveBeenCalled();
  },
);

it("uses the résumé paper color and paints a multiline title on the front only", () => {
  const site = document.createElement("div");
  site.className = "resume-site";
  site.style.setProperty("--background", "#f5eddb");
  site.style.setProperty("--foreground", "#262626");
  site.style.setProperty("--accent", "#d53535");
  document.body.appendChild(site);

  const title = "An intentionally wide title";
  const { canvas, paints } = draw({ mode: 1, lines: [title, "SEOJing"] });
  expect(paints.filter((color) => color === "#f5eddb")).toHaveLength(2);
  expect(canvas.fillText).toHaveBeenCalledTimes(2);
  expect(canvas.fillText).toHaveBeenNthCalledWith(
    1,
    title,
    50,
    expect.any(Number),
  );
  expect(canvas.fillText).toHaveBeenNthCalledWith(
    2,
    "SEOJing",
    50,
    expect.any(Number),
  );
  expect(canvas.transform).toHaveBeenCalledOnce();
  expect(canvas.save.mock.calls).toHaveLength(canvas.restore.mock.calls.length);
});

it("keeps the flat sheet but leaves the title invisible at the start of a fold", () => {
  const { canvas, paints } = draw({
    mode: 1,
    v: -1,
    lines: ["SEOJing"],
    textAlpha: 0,
  });
  expect(paints).toContain("#f0eee9");
  expect(canvas.fillText).not.toHaveBeenCalled();
  expect(canvas.transform).not.toHaveBeenCalled();
});

it("no longer paints paper once the fold has left the page", () => {
  const { canvas, paints } = draw({ mode: 1, v: flipLength(size, size) + 1 });
  expect(paints).not.toContain("#f0eee9");
  expect(canvas.transform).not.toHaveBeenCalled();
});
