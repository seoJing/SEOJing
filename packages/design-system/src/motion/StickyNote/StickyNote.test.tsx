import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { StickyNote } from "./StickyNote";

vi.mock("../gsap", () => ({ prefersReducedMotion: () => false }));
vi.mock("modern-screenshot", () => ({
  domToCanvas: () => new Promise(() => {}),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function pointer(type: string, id: number, pointerType = "mouse") {
  return Object.assign(new MouseEvent(type, { bubbles: true, button: 0 }), {
    pointerId: id,
    pointerType,
  });
}

it("does not start a second drag or release the first while capture is pending", () => {
  const add = vi.spyOn(window, "addEventListener");
  const remove = vi.spyOn(window, "removeEventListener");
  const { container, unmount } = render(<StickyNote>Note</StickyNote>);
  const note = container.firstElementChild!;
  fireEvent(note, pointer("pointerdown", 1));
  fireEvent(note, pointer("pointerdown", 2));
  expect(
    add.mock.calls.filter(([event]) => event === "pointermove"),
  ).toHaveLength(1);
  fireEvent(window, pointer("pointerup", 2));
  expect(
    remove.mock.calls.filter(([event]) => event === "pointermove"),
  ).toHaveLength(0);
  unmount();
  expect(
    remove.mock.calls.filter(([event]) => event === "pointermove"),
  ).toHaveLength(1);
});

it("reveals a touch tap even when click is delivered as a MouseEvent", () => {
  render(
    <StickyNote revealLabel="Open note" revealedContent="Contact">
      Note
    </StickyNote>,
  );
  const button = screen.getByRole("button", { name: "Open note" });
  fireEvent(button, pointer("pointerdown", 1, "touch"));
  fireEvent(window, pointer("pointerup", 1, "touch"));
  fireEvent.click(button, { detail: 1 });
  expect(screen.getByText("Contact")).toBeTruthy();
});

it("reveals and restores the note with dragging disabled, without nesting its links in a button", () => {
  render(
    <StickyNote
      peelable={false}
      revealLabel="Open note"
      revealedContent={<p>Contact details</p>}
    >
      <a href="/profile">Profile</a>
    </StickyNote>,
  );
  const button = screen.getByRole("button", { name: "Open note" });
  expect(button).not.toHaveProperty("disabled", true);
  expect(button.contains(screen.getByRole("link", { name: "Profile" }))).toBe(
    false,
  );
  fireEvent.click(button, {
    detail: 0,
  });
  expect(screen.getByText("Contact details")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "다시 붙이기" }));
  expect(screen.queryByText("Contact details")).toBeNull();
});
