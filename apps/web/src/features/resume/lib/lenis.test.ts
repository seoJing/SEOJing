import type Lenis from "lenis";
import { afterEach, expect, it, vi } from "vitest";
import { lenisRef, scrollToY } from "./lenis";

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock("@app/design-system/motion/gsap", () => ({
  prefersReducedMotion: () => motion.reduced,
}));

afterEach(() => {
  lenisRef.current = null;
  vi.restoreAllMocks();
});

it.each([true, false])(
  "uses a single scroller and honors reduced motion (%s)",
  (reduced) => {
    motion.reduced = reduced;
    const nativeScroll = vi
      .spyOn(window, "scrollTo")
      .mockImplementation(() => {});
    scrollToY(400);
    expect(nativeScroll).toHaveBeenCalledWith({
      top: 400,
      behavior: reduced ? "instant" : "smooth",
    });

    const scrollTo = vi.fn();
    lenisRef.current = { scrollTo } as unknown as Lenis;
    scrollToY(0);
    expect(scrollTo).toHaveBeenCalledWith(
      0,
      reduced ? { immediate: true } : { duration: 1.1 },
    );
    expect(nativeScroll).toHaveBeenCalledOnce();
  },
);
