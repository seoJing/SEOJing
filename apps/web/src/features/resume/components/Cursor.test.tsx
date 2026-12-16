import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Cursor } from "./Cursor";

const motion = vi.hoisted(() => ({
  set: vi.fn(),
  quickTo: vi.fn(),
  reduced: false,
}));
vi.mock("@app/design-system/motion/gsap", () => ({
  gsap: { set: motion.set, quickTo: motion.quickTo },
  prefersReducedMotion: () => motion.reduced,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  motion.reduced = false;
});

function fixture(fine: boolean, reduced = false) {
  vi.stubGlobal("matchMedia", () => ({ matches: fine }));
  motion.reduced = reduced;
  const tween = Object.assign(vi.fn(), { tween: { kill: vi.fn() } });
  motion.quickTo.mockReturnValue(tween);
  const view = render(
    <>
      <Cursor />
      <button data-cursor="View">Project</button>
    </>,
  );
  return {
    ...view,
    hint: view.container.querySelector(".resume-cursor-hint")!,
    target: view.getByRole("button"),
    tween,
  };
}

it("does not track contact on a coarse pointer device", () => {
  const { hint, target } = fixture(false);
  fireEvent.pointerMove(target, { pointerType: "touch" });
  expect(hint).not.toHaveAttribute("data-visible");
  expect(motion.quickTo).not.toHaveBeenCalled();
});

it("snaps without cursor tweens when reduced motion is requested", () => {
  const { hint, target } = fixture(true, true);
  fireEvent.pointerMove(target, {
    pointerType: "mouse",
    clientX: 20,
    clientY: 30,
  });
  fireEvent.pointerMove(target, {
    pointerType: "mouse",
    clientX: 40,
    clientY: 50,
  });
  expect(hint).toHaveAttribute("data-visible");
  expect(hint).toHaveTextContent("View");
  expect(motion.set).toHaveBeenLastCalledWith(hint, { x: 40, y: 63 });
  expect(motion.quickTo).not.toHaveBeenCalled();
});

it("hides when the pointer leaves and removes the listener on unmount", () => {
  const { hint, target, unmount, tween } = fixture(true);
  fireEvent.pointerMove(target, {
    pointerType: "mouse",
    clientX: 20,
    clientY: 30,
  });
  expect(hint).toHaveAttribute("data-visible");
  fireEvent.pointerLeave(document.documentElement);
  expect(hint).not.toHaveAttribute("data-visible");
  unmount();
  expect(tween.tween.kill).toHaveBeenCalledTimes(2);
  motion.set.mockClear();
  const button = document.createElement("button");
  button.dataset.cursor = "View";
  document.body.appendChild(button);
  try {
    fireEvent.pointerMove(button, { pointerType: "mouse" });
    expect(motion.set).not.toHaveBeenCalled();
  } finally {
    button.remove();
  }
});
