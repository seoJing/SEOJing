import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Hero } from "./Hero";

vi.mock("@app/design-system/motion/gsap", () => ({
  prefersReducedMotion: () => true,
}));
vi.mock("@/features/resume/lib/color", () => ({ cssToRgb: () => [1, 1, 1] }));
const renderer = vi.hoisted(() => ({ mountCalls: 0, unmountCalls: 0 }));
vi.mock("@/features/resume/lib/hero-wall", () => ({
  HeroWall: class {
    mount() {
      renderer.mountCalls++;
    }
    unmount() {
      renderer.unmountCalls++;
    }
  },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  renderer.mountCalls = renderer.unmountCalls = 0;
});

it("shows the fallback on context loss and remounts when WebGL recovers", () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  const { container, unmount } = render(<Hero />);
  const canvas = container.querySelector("canvas")!;
  const wall = canvas.parentElement!;
  expect(wall.hasAttribute("data-hero-ready")).toBe(true);
  const lost = new Event("webglcontextlost", { cancelable: true });
  fireEvent(canvas, lost);
  expect(wall.hasAttribute("data-hero-ready")).toBe(false);
  expect(wall.querySelector(".hero-fallback")?.textContent).toBe("SEO Jing");
  expect(lost.defaultPrevented).toBe(true);
  expect(renderer.unmountCalls).toBe(1);
  fireEvent(canvas, new Event("webglcontextrestored"));
  expect(wall.hasAttribute("data-hero-ready")).toBe(true);
  expect(renderer.mountCalls).toBe(2);
  unmount();
  expect(renderer.unmountCalls).toBe(2);
});
