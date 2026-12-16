import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { scrollToY } from "@/features/resume/lib/lenis";
import { ScrollRail } from "./ScrollRail";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/features/resume/lib/lenis", () => ({ scrollToY: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("scrolls proportionally when a rescan removes the hovered marker", () => {
  vi.useFakeTimers();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(
    () => window.innerHeight + 1000,
  );
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const top =
        this.id === "cases"
          ? 996
          : this.id === "projects"
            ? 896
            : this.id === "profile"
              ? 296
              : 0;
      return new DOMRect(0, top, 80, 100);
    },
  );

  const { rerender } = render(
    <>
      <section id="profile" />
      <section id="projects" />
      <section id="cases" />
      <ScrollRail />
    </>,
  );
  act(() => vi.advanceTimersToNextFrame());
  const rail = screen.getByRole("navigation").querySelector("div");
  if (!rail) throw new Error("Expected a scroll rail");
  fireEvent(
    rail,
    new MouseEvent("pointermove", { bubbles: true, clientY: 80 }),
  );
  expect(rail.dataset.cursor).toBeTruthy();

  rerender(
    <>
      <section id="profile" />
      {null}
      <section id="cases" />
      <ScrollRail />
    </>,
  );
  fireEvent(window, new Event("resize"));
  fireEvent.click(rail, { clientY: 65 });
  expect(scrollToY).toHaveBeenCalledWith(650);
});
