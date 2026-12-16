import { afterEach, expect, it, vi } from "vitest";

async function setup() {
  vi.useFakeTimers();
  vi.resetModules();
  return import("./intro");
}

afterEach(() => vi.useRealTimers());

it("starts the hero even if no curtain signals completion", async () => {
  const { onIntroDone, markIntroDone } = await setup();
  const start = vi.fn();
  const cleanup = onIntroDone(start);
  try {
    expect(start).not.toHaveBeenCalled();
    vi.advanceTimersByTime(3000);
    expect(start).toHaveBeenCalledOnce();
    const remount = vi.fn();
    onIntroDone(remount)();
    expect(remount).toHaveBeenCalledOnce();
    markIntroDone();
    expect(start).toHaveBeenCalledOnce();
  } finally {
    cleanup();
  }
});

it("honors curtain completion and cancels pending work on unmount", async () => {
  const { onIntroDone, markIntroDone } = await setup();
  const start = vi.fn();
  const canceled = vi.fn();
  onIntroDone(start);
  onIntroDone(canceled)();
  markIntroDone();
  expect(start).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(3000);
  expect(start).toHaveBeenCalledOnce();
  expect(canceled).not.toHaveBeenCalled();
});
