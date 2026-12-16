import type Lenis from "lenis";
import { prefersReducedMotion } from "@app/design-system/motion/gsap";

/** SmoothScroll이 만든 Lenis 인스턴스를 다른 컴포넌트(스크롤 레일 등)가 쓰도록 공유한다 */
export const lenisRef: { current: Lenis | null } = { current: null };

export function scrollToY(y: number) {
  const reduce = prefersReducedMotion();
  if (lenisRef.current) {
    lenisRef.current.scrollTo(
      y,
      reduce ? { immediate: true } : { duration: 1.1 },
    );
  } else window.scrollTo({ top: y, behavior: reduce ? "instant" : "smooth" });
}
