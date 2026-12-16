import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SmoothScroll } from "./SmoothScroll";
import { lenisRef } from "@/features/resume/lib/lenis";

const mocks = vi.hoisted(() => ({
  ticker: { add: vi.fn(), remove: vi.fn(), lagSmoothing: vi.fn() },
  raf: vi.fn(),
  destroy: vi.fn(),
}));
vi.mock("lenis", () => ({
  default: class {
    on() {}
    raf = mocks.raf;
    destroy = mocks.destroy;
  },
}));
vi.mock("@app/design-system/motion/gsap", () => ({
  gsap: { ticker: mocks.ticker },
  prefersReducedMotion: () => false,
  ScrollTrigger: { update: vi.fn() },
}));

it("detaches the Lenis tick without changing the shared ticker settings", () => {
  const { unmount } = render(<SmoothScroll />);
  const tick = mocks.ticker.add.mock.calls[0]![0];
  tick(0.125);
  expect(mocks.raf).toHaveBeenCalledWith(125);
  unmount();
  expect(mocks.ticker.remove).toHaveBeenCalledWith(tick);
  expect(mocks.destroy).toHaveBeenCalledOnce();
  expect(lenisRef.current).toBeNull();
  expect(mocks.ticker.lagSmoothing).not.toHaveBeenCalled();
});
