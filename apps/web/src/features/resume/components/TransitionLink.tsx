"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { lenisRef } from "@/features/resume/lib/lenis";
import { usePageTransition } from "./PageTransition";

/** 경로 변경에는 페이지 전환을, 같은 페이지 앵커에는 스크롤만 적용합니다. */
export function TransitionLink({
  href,
  label,
  onClick,
  ...rest
}: Omit<React.ComponentProps<typeof Link>, "href"> & {
  href: string;
  label?: string;
}) {
  const go = usePageTransition();
  const pathname = usePathname();
  return (
    <Link
      {...rest}
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
          return;
        if (rest.target && rest.target !== "_self") return;
        const target = new URL(href, window.location.href);
        if (target.origin !== window.location.origin) return;
        if (target.pathname === pathname) {
          if (target.search !== window.location.search || !target.hash) return;
          const section = document.getElementById(target.hash.slice(1));
          if (!section) return;
          e.preventDefault();
          // Lenis의 전역 클릭 핸들러와 라우터가 같은 앵커를 다시 처리하지 않게 합니다.
          e.stopPropagation();
          if (window.location.hash !== target.hash) {
            window.history.pushState(null, "", target);
          }
          const lenis = lenisRef.current;
          if (lenis) lenis.scrollTo(section);
          else section.scrollIntoView({ behavior: "instant" });
          return;
        }
        if (!go) return;
        e.preventDefault();
        go(href, label);
      }}
    />
  );
}
