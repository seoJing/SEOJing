"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "../gsap.js";

/** 스크롤 진입 시 페이드업. JS가 없거나 reduced-motion이면 그냥 보입니다. */
export function Reveal({
  children,
  className,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (prefersReducedMotion() || !ref.current) return;
      gsap.from(ref.current, {
        opacity: 0,
        y: 48,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: { trigger: ref.current, start: "top 85%", once: true },
      });
    },
    { scope: ref },
  );
  return (
    <section ref={ref} id={id} className={className}>
      {children}
    </section>
  );
}
