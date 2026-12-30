"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, SplitText, useGSAP } from "../gsap.js";

/** 제목을 줄 단위로 쪼개 마스크 아래에서 올라오게 합니다 (스크롤 진입 시 1회). */
export function SplitReveal({
  contentKey,
  ...props
}: AnimatedHeadingProps & {
  /** Change with the content so React replaces the SplitText-owned subtree. */
  contentKey: string;
}) {
  return <SplitRevealContent key={contentKey} {...props} />;
}

type AnimatedHeadingProps = {
  children: React.ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3" | "p";
};

function SplitRevealContent({
  children,
  className,
  as: Tag = "h2",
}: AnimatedHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el || prefersReducedMotion()) return;
      SplitText.create(el, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) => {
          // 마스크가 글자 아랫꼬리(j, g, p)를 자르지 않게 여유를 주고, 같은 양만큼 당겨 높이는 유지
          for (const m of self.masks ?? []) m.classList.add("sj-split-mask");
          return gsap.from(self.lines, {
            yPercent: 110,
            duration: 0.9,
            stagger: 0.08,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          });
        },
      });
    },
    { scope: ref },
  );
  return (
    <Tag ref={ref as never} className={className}>
      {children}
    </Tag>
  );
}
