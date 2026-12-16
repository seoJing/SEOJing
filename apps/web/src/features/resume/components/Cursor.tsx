"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@app/design-system/motion/gsap";

/** `data-cursor="라벨"` 이 붙은 요소 위에서 커서가 라벨 pill로 바뀝니다. 터치 기기에서는 렌더만 하고 숨김. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches)
      return;
    const el = ref.current;
    if (!el) return;
    gsap.set(el, { xPercent: -50, yPercent: 0, x: -200, y: -200 });
    const options = { duration: 0.16, ease: "power2" };
    const reduced = prefersReducedMotion();
    const xTo = reduced ? null : gsap.quickTo(el, "x", options);
    const yTo = reduced ? null : gsap.quickTo(el, "y", options);
    const hide = () => {
      delete el.dataset.visible;
    };
    const onMove = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest?.(
        "[data-cursor]",
      );
      const label = target?.getAttribute("data-cursor");
      if (!label || e.pointerType === "touch") return hide();
      if (el.textContent !== label) el.textContent = label;
      const margin = el.offsetWidth / 2 + 6;
      const x = Math.max(
        margin,
        Math.min(window.innerWidth - margin, e.clientX),
      );
      const y =
        e.clientY + el.offsetHeight + 13 > window.innerHeight
          ? e.clientY - el.offsetHeight - 12
          : e.clientY + 13;
      if (xTo && yTo && el.hasAttribute("data-visible")) {
        xTo(x);
        yTo(y);
      } else gsap.set(el, { x, y });
      el.dataset.visible = "";
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", hide);
      xTo?.tween.kill();
      yTo?.tween.kill();
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="resume-cursor-hint pointer-events-none fixed top-0 left-0 z-9999 hidden scale-75 items-center justify-center rounded-full border border-app-primary/30 bg-resume-paper px-6 py-2.5 text-lg font-bold whitespace-nowrap text-app-primary opacity-0 shadow-resume-paper transition-[opacity,scale] duration-150 data-visible:scale-100 data-visible:opacity-100 can-hover:flex motion-reduce:transition-none md:text-xl"
    />
  );
}
