import {
  cleanup,
  fireEvent,
  render,
  screen,
  act,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PageTransitionProvider, usePageTransition } from "./PageTransition";

const state = vi.hoisted(() => ({
  pathname: "/",
  reduced: false,
  push: vi.fn(),
  to: vi.fn(),
  draw: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => state.pathname,
  useRouter: () => ({ push: state.push }),
}));
vi.mock("@app/design-system/motion/gsap", () => ({
  gsap: { to: state.to },
  prefersReducedMotion: () => state.reduced,
}));

vi.mock("@/features/resume/lib/paper-flip", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/resume/lib/paper-flip")
  >()),
  drawFlip: state.draw,
}));

function Link({ href }: { href: string }) {
  const go = usePageTransition();
  return <button onClick={() => go?.(href)}>Next</button>;
}

function fixture(href = "/projects/1") {
  return (
    <PageTransitionProvider>
      <Link href={href} />
    </PageTransitionProvider>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  state.pathname = "/";
  state.reduced = false;
  state.push.mockReset();
  state.to.mockReset();
  state.draw.mockReset();
});

it("uses the homeward direction for a home link with a query and hash", () => {
  state.pathname = "/projects/1";
  const ctx = { setTransform: vi.fn() } as unknown as CanvasRenderingContext2D;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx);
  state.to.mockReturnValue({ kill: vi.fn() });
  render(fixture("/?from=project#cases"));
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  act(() => state.to.mock.calls[0]![1].onUpdate());
  expect(state.draw).toHaveBeenCalledWith(
    ctx,
    window.innerWidth,
    window.innerHeight,
    expect.objectContaining({ dir: -1 }),
  );
});

it.each([false, true])(
  "navigates directly without a canvas or with reduced motion (%s)",
  (reduced) => {
    state.reduced = reduced;
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    render(fixture());
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(state.push).toHaveBeenCalledWith("/projects/1");
    expect(state.to).not.toHaveBeenCalled();
  },
);

it("kills the pending animation on unmount", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    {} as CanvasRenderingContext2D,
  );
  const kill = vi.fn();
  state.to.mockReturnValue({ kill });
  const { unmount } = render(fixture());
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  unmount();
  expect(kill).toHaveBeenCalledOnce();
  expect(state.push).not.toHaveBeenCalled();
});

it("reveals only once when a late route update follows the timeout", () => {
  vi.useFakeTimers();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    {} as CanvasRenderingContext2D,
  );
  state.to.mockReturnValue({ kill: vi.fn() });
  const { rerender, container } = render(fixture());
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  act(() => state.to.mock.calls[0]![1].onComplete());
  expect(state.push).toHaveBeenCalledWith("/projects/1");
  act(() => vi.advanceTimersByTime(3000));
  state.pathname = "/projects/1";
  rerender(fixture());
  expect(state.to).toHaveBeenCalledTimes(2);
  act(() => state.to.mock.calls[1]![1].onComplete());
  expect(container.querySelector("canvas")?.style.visibility).toBe("hidden");
});
