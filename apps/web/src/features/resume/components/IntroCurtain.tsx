"use client";

import { useRef, useState } from "react";
import { profile } from "@/features/resume/content/site";
import {
  gsap,
  prefersReducedMotion,
  useGSAP,
} from "@app/design-system/motion/gsap";
import { markIntroDone } from "@/features/resume/lib/intro";
import { drawFlip, flipLength } from "@/features/resume/lib/paper-flip";
import "./intro-curtain.css";

const KEY = "intro-played";
// This static script runs before the curtain's first paint, not after hydration.
const primeCurtain = `try {
  if (!location.pathname.startsWith('/design-system') &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches &&
      !sessionStorage.getItem(${JSON.stringify(KEY)})) {
    document.documentElement.classList.add('resume-intro-pending');
  }
} catch {}`;

function hasPlayed() {
  try {
    return Boolean(sessionStorage.getItem(KEY));
  } catch {
    return false;
  }
}

/**
 * 첫 방문에만 재생되는 인트로. 인트로 문구가 적힌 종이가 덮고 있다가,
 * 오른쪽 아래에서 왼쪽 위로 넘겨지며 히어로가 드러난다. 페이지 전환과 같은 종이 넘김을 쓴다.
 */
export function IntroCurtain() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [gone, setGone] = useState(false);

  useGSAP(
    () => {
      const html = document.documentElement;
      const cv = canvas.current;
      const box = root.current;
      if (
        !cv ||
        !box ||
        window.location.pathname.startsWith("/design-system") ||
        prefersReducedMotion() ||
        getComputedStyle(box).visibility === "hidden" ||
        hasPlayed()
      ) {
        html.classList.remove("resume-intro-pending");
        setGone(true);
        markIntroDone();
        return;
      }
      const W = window.innerWidth;
      const H = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      const ctx = cv.getContext("2d");
      if (!ctx) {
        html.classList.remove("resume-intro-pending");
        setGone(true);
        markIntroDone();
        return;
      }
      html.classList.add("is-loading");
      box.dataset.active = "";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const releaseCurtain = () => {
        html.classList.remove("is-loading", "resume-intro-pending");
        delete box.dataset.active;
        box.style.removeProperty("background");
        markIntroDone();
      };

      const state = { v: 0, a: 0 };
      const draw = () =>
        drawFlip(ctx, W, H, {
          mode: 1,
          v: state.v,
          dir: 1,
          lines: profile.tagline,
          textAlpha: state.a,
        });
      draw();

      const tl = gsap.timeline({
        onComplete: () => {
          releaseCurtain();
          setGone(true);
          try {
            sessionStorage.setItem(KEY, "1");
          } catch {
            /* Storage is optional. */
          }
        },
      });
      tl.to(state, {
        a: 1,
        duration: 0.8,
        ease: "power2.out",
        onUpdate: draw,
      })
        .call(
          () => {
            box.style.background = "transparent"; // 종이는 캔버스가 그린다
          },
          [],
          "+=0.7",
        )
        .to(state, {
          v: flipLength(W, H),
          duration: 1.6,
          ease: "power2.inOut",
          onUpdate: draw,
        })
        .call(markIntroDone, [], "<0.55");
      return releaseCurtain;
    },
    { scope: root },
  );

  if (gone) return null;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: primeCurtain }} />
      <div
        ref={root}
        aria-busy="true"
        className="resume-intro-curtain fixed inset-0 z-999 bg-app-bg"
      >
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      </div>
    </>
  );
}
