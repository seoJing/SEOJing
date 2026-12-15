import { afterEach, expect, it, vi } from "vitest";
import { cssToRgb } from "./color";

afterEach(() => vi.restoreAllMocks());

it.each([
  ["invalid", [1, 0.8, 0.5]],
  ["#000000", [0, 0, 0]],
] as const)("distinguishes %s from a failed assignment", (color, expected) => {
  let style = "#000000";
  const context = {
    get fillStyle() {
      return style;
    },
    set fillStyle(value: string) {
      if (value !== "invalid") style = value;
    },
    fillRect: vi.fn(),
    getImageData: () => ({ data: [0, 0, 0, 255] }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  expect(cssToRgb(color)).toEqual(expected);
});
