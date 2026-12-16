"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";
import { gsap, prefersReducedMotion } from "@app/design-system/motion/gsap";
import { drawFlip, flipLength } from "@/features/resume/lib/paper-flip";
import "./page-transition.css";

type Go = (href: string, label?: string) => void;
const Ctx = createContext<Go | null>(null);
export const usePageTransition = () => useContext(Ctx);

/**
 * 페이지 이동 시 종이 한 장이 대각선으로 넘어가는 트랜지션.
 * 상세로 갈 때: 오른쪽 아래 → 왼쪽 위로 덮고, 같은 방향으로 넘겨 새 페이지를 드러낸다.
 * 홈으로 올 때: 방향을 뒤집는다(왼쪽 위 → 오른쪽 아래).
 */
export function PageTransitionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const canvas = useRef<HTMLCanvasElement>(null);
  const busy = useRef(false);
  const awaitingRoute = useRef(false);
  const tween = useRef<ReturnType<typeof gsap.to> | null>(null);
  const prev = useRef(pathname);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dirRef = useRef(1);
  const labelRef = useRef("");
  // mode: 0 = 덮는 중(g: 덮인 길이), 1 = 넘기는 중(f: 접힘선 위치)
  const st = useRef({ mode: 0, v: 0 });

  const draw = useCallback(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const W = window.innerWidth;
    const dpr = cv.width / W;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFlip(ctx, W, window.innerHeight, {
      mode: st.current.mode as 0 | 1,
      v: st.current.v,
      dir: dirRef.current as 1 | -1,
      lines: labelRef.current ? [labelRef.current] : [],
      textAlpha: 1,
    });
  }, []);

  const resize = useCallback(() => {
    const cv = canvas.current;
    if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(window.innerWidth * dpr);
    cv.height = Math.round(window.innerHeight * dpr);
  }, []);

  const finish = useCallback(() => {
    clearTimeout(timer.current);
    awaitingRoute.current = false;
    tween.current?.kill();
    tween.current = null;
    const cv = canvas.current;
    if (cv) {
      cv.style.visibility = "hidden";
      cv.style.pointerEvents = "none";
      cv.removeAttribute("aria-busy");
    }
    busy.current = false;
  }, []);

  const reveal = useCallback(() => {
    if (!awaitingRoute.current) return;
    awaitingRoute.current = false;
    clearTimeout(timer.current);
    const L = flipLength(window.innerWidth, window.innerHeight);
    st.current = { mode: 1, v: 0 };
    tween.current = gsap.to(st.current, {
      v: L,
      duration: 1.05,
      delay: 0.18,
      ease: "power2.inOut",
      onUpdate: draw,
      onComplete: finish,
    });
  }, [draw, finish]);

  const go = useCallback<Go>(
    (href, text = "") => {
      if (busy.current) return;
      const cv = canvas.current;
      if (prefersReducedMotion() || !cv?.getContext("2d"))
        return router.push(href);
      busy.current = true;
      dirRef.current =
        new URL(href, window.location.href).pathname === "/" ? -1 : 1;
      labelRef.current = text;
      resize();
      cv.style.visibility = "visible";
      cv.style.pointerEvents = "auto";
      cv.setAttribute("aria-busy", "true");
      const L = flipLength(window.innerWidth, window.innerHeight);
      st.current = { mode: 0, v: 0 };
      tween.current = gsap.to(st.current, {
        v: L,
        duration: 0.6,
        ease: "power3.inOut",
        onUpdate: draw,
        onComplete: () => {
          awaitingRoute.current = true;
          timer.current = setTimeout(reveal, 3000); // 이동이 실패해도 화면이 막히지 않게
          router.push(href);
        },
      });
    },
    [draw, reveal, resize, router],
  );

  useEffect(() => {
    if (prev.current === pathname) return;
    prev.current = pathname;
    reveal();
  }, [pathname, reveal]);

  useEffect(() => finish, [finish]);

  return (
    <Ctx.Provider value={go}>
      {children}
      <canvas ref={canvas} className="pt-canvas" aria-hidden="true" />
    </Ctx.Provider>
  );
}
