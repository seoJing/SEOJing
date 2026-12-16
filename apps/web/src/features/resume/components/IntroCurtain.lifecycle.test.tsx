import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { IntroCurtain } from "./IntroCurtain";
import { onIntroDone } from "@/features/resume/lib/intro";

const flip = vi.hoisted(() => ({
  start: undefined as (() => void) | undefined,
}));
vi.mock("@app/design-system/motion/gsap", async () => {
  const { useLayoutEffect } = await import("react");
  const timeline = {
    to: () => timeline,
    call: (callback: () => void) => {
      flip.start ??= callback;
      return timeline;
    },
  };
  return {
    gsap: { timeline: () => timeline },
    prefersReducedMotion: () => false,
    useGSAP: (effect: () => void | (() => void)) =>
      useLayoutEffect(() => effect(), [effect]),
  };
});
vi.mock("@/features/resume/lib/paper-flip", () => ({
  drawFlip: vi.fn(),
  flipLength: () => 1,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.documentElement.classList.remove(
    "resume-intro-pending",
    "is-loading",
  );
});

it("releases the intro state when the curtain unmounts mid-flip", () => {
  document.documentElement.classList.add("resume-intro-pending");
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    setTransform: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
  const { container, unmount } = render(<IntroCurtain />);
  const curtain = container.querySelector<HTMLElement>(
    ".resume-intro-curtain",
  )!;
  const finished = vi.fn();
  const unsubscribe = onIntroDone(finished);
  try {
    flip.start!();
    expect(curtain.style.background).toBe("transparent");
    expect(document.documentElement.classList.contains("is-loading")).toBe(
      true,
    );
    unmount();
    expect(
      document.documentElement.classList.contains("resume-intro-pending"),
    ).toBe(false);
    expect(document.documentElement.classList.contains("is-loading")).toBe(
      false,
    );
    expect(curtain.style.background).toBe("");
    expect(curtain.hasAttribute("data-active")).toBe(false);
    expect(finished).toHaveBeenCalledOnce();
  } finally {
    unsubscribe();
  }
});
