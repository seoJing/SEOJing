"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, SplitText, useGSAP } from "../gsap.js";

/** 스크롤에 맞춰 글자가 하나씩 진해지는 텍스트 (opacity .72 → 1, scrub). */
export function ScrubText({
  contentKey,
  ...props
}: AnimatedTextProps & {
  /** Change with the content so React replaces the SplitText-owned subtree. */
  contentKey: string;
}) {
  return <ScrubTextContent key={contentKey} {...props} />;
}

type AnimatedTextProps = { children: React.ReactNode; className?: string };

function ScrubTextContent({ children, className }: AnimatedTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el || prefersReducedMotion()) return;
      const split = SplitText.create(el, { type: "chars,words" });
      gsap.set(split.chars, { opacity: 0.72 });
      gsap
        .timeline({
          defaults: { ease: "power3.out" },
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            end: "top 35%",
            scrub: true,
          },
        })
        .to(split.chars, { opacity: 1, stagger: 0.05 });
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
