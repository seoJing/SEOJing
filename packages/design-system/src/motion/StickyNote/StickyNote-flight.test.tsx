import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { StickyNote } from "./StickyNote";

const state = vi.hoisted(() => ({
  detached: false,
  asleep: false,
  shadows: [] as number[],
}));
vi.mock("../gsap", () => ({ prefersReducedMotion: () => false }));
vi.mock("../color", () => ({ cssToRgb: () => [1, 1, 1] }));
vi.mock("modern-screenshot", () => ({
  domToCanvas: () => document.createElement("canvas"),
}));
vi.mock("../peel-flight", () => ({
  exitEdge: () => (state.detached ? "left" : null),
}));
vi.mock("../peel-gl", () => ({
  PeelGL: class {
    setPaper() {}
    place() {}
    render(_vertices: Float32Array, shadow: number) {
      state.shadows.push(shadow);
    }
    destroy() {}
  },
}));
vi.mock("../peel-sim", () => ({
  PeelSim: class {
    get isDetached() {
      return state.detached;
    }
    get isHanging() {
      return !state.detached;
    }
    get asleep() {
      return state.asleep;
    }
    lift01 = 0;
    grab() {}
    pull() {}
    release() {}
    restick() {}
    step() {}
    fill() {}
  },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  state.detached = state.asleep = false;
  state.shadows.length = 0;
});

async function hangNote(revealedContent?: string) {
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) =>
    frames.push(fn),
  );
  vi.stubGlobal("cancelAnimationFrame", () => {});
  const { container, rerender } = render(
    <StickyNote revealedContent={revealedContent}>Note</StickyNote>,
  );
  const note = container.firstElementChild!;
  const event = (type: string) =>
    Object.assign(new MouseEvent(type, { bubbles: true }), { pointerId: 1 });
  fireEvent(note, event("pointerdown"));
  await waitFor(() => expect(frames).toHaveLength(1));
  fireEvent(window, event("pointerup"));
  act(() => frames.shift()!(0));
  expect(note.hasAttribute("data-peeled")).toBe(true);
  expect(note.hasAttribute("data-away")).toBe(false);
  return { note, frames, rerender };
}

it("keeps a hanging note away when it detaches and exits without another drag", async () => {
  const { note, frames } = await hangNote();
  state.detached = true;
  act(() => frames.shift()!(17));
  expect(document.querySelector(".sn-canvas")).toBeNull();
  expect(note.hasAttribute("data-away")).toBe(true);
});

it("offers a restick action while partially peeled without revealing the hidden content", async () => {
  state.asleep = true;
  const { note } = await hangNote("Contact details");
  expect(screen.queryByText("Contact details")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "다시 붙이기" }));
  expect(note.hasAttribute("data-returning")).toBe(true);
});

it("uses the latest revealed content when a note detaches mid-session", async () => {
  const { note, frames, rerender } = await hangNote();
  rerender(<StickyNote revealedContent="Loaded details">Note</StickyNote>);
  state.detached = true;
  act(() => frames.shift()!(17));
  expect(note.hasAttribute("data-revealed")).toBe(true);
  expect(note.textContent).toContain("Loaded details");
});

it("keeps the last rendered shadow when a resting note is redrawn on scroll", async () => {
  state.asleep = true;
  await hangNote();
  expect(state.shadows).toEqual([0.4]);
  fireEvent.scroll(window);
  expect(state.shadows).toEqual([0.4, 0.4]);
});
