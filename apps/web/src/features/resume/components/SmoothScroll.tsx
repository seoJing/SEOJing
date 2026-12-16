"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import {
  gsap,
  prefersReducedMotion,
  ScrollTrigger,
} from "@app/design-system/motion/gsap";
import { lenisRef } from "@/features/resume/lib/lenis";

/** Lenis ↔ GSAP ticker ↔ ScrollTrigger 연결. reduced-motion이면 네이티브 스크롤 유지. */
export function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.1 });
    lenisRef.current = lenis;
    const onTick = (time: number) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(onTick);
    return () => {
      gsap.ticker.remove(onTick);
      lenisRef.current = null;
      lenis.destroy();
    };
  }, []);
  return null;
}
