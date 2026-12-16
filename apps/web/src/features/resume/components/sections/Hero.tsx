"use client";

import { useEffect, useMemo, useRef, useState } from "react";
// The résumé content contract is already on the base branch (#76).
import { fmt, profile, ui } from "@/features/resume/content/site";
import { cssToRgb } from "@/features/resume/lib/color";
import { prefersReducedMotion } from "@app/design-system/motion/gsap";
import { HeroWall } from "@/features/resume/lib/hero-wall";
import { onIntroDone } from "@/features/resume/lib/intro";
import { buildLayout, hash01 } from "@/features/resume/lib/pixel-font";
import "./hero.css";

/** 포스트잇으로 만든 "SEO JING"을 캔버스 하나에 그립니다. */
export function Hero() {
  const wallRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const introPlayed = useRef(false);

  const [mode, setMode] = useState<"single" | "stacked">("single");

  const layout = useMemo(() => buildLayout(mode), [mode]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const sync = () => setMode(mq.matches ? "stacked" : "single");
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 레이아웃(글자 배치)이 바뀔 때마다 엔진을 다시 만듦
  useEffect(() => {
    const wall = wallRef.current;
    const canvas = canvasRef.current;
    if (!wall || !canvas) return;
    const reduced = prefersReducedMotion();
    let wallGl: HeroWall | null = null;
    let offIntro = () => {};
    const stop = () => {
      offIntro();
      wallGl?.unmount();
      wallGl = null;
      delete wall.dataset.heroReady;
    };
    const start = () => {
      if (wallGl) return;
      try {
        const style = getComputedStyle(
          document.querySelector(".resume-site") ?? document.documentElement,
        );
        const tones = [1, 2, 3, 4, 5].map((k) =>
          cssToRgb(style.getPropertyValue(`--note-${k}`).trim() || "#ffb060"),
        );
        wallGl = new HeroWall(
          wall,
          canvas,
          layout,
          {
            headerH: 72,
            fillWidth: true,
            tones,
            toneOf: (i, x, cols) =>
              Math.round(1 + (x / cols) * 2 + hash01(i, 1) * 2.4),
            tiltOf: (i) => (hash01(i, 2) - 0.5) * 5,
          },
          reduced,
        );
        wallGl.mount();

        // 인트로 커튼이 걷힌 뒤에 한 장씩 붙는 등장 연출
        if (reduced || introPlayed.current) {
          if (!reduced) wallGl.showStatic();
          introPlayed.current = true;
          wall.dataset.heroReady = "";
        } else {
          offIntro = onIntroDone(() => {
            wallGl?.startIntro();
            introPlayed.current = true;
            wall.dataset.heroReady = "";
          });
        }
      } catch (err) {
        stop();
        console.warn(
          "[Hero] WebGL을 쓸 수 없어 포스트잇 벽을 그리지 못했습니다",
          err,
        );
      }
    };
    const onContextLost = (event: Event) => {
      event.preventDefault(); // Let the browser restore this canvas's context.
      stop();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", start);
    start();
    return () => {
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", start);
      stop();
    };
  }, [layout]);

  return (
    <section id="main" className="hero">
      <h1 className="sr-only">
        {fmt(ui.hero.srTitle, { name: profile.name })}
      </h1>

      <div ref={wallRef} className="hero-wall resume-content-width">
        <span className="hero-fallback" aria-hidden="true">
          {profile.nameEn}
        </span>
        <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />
      </div>
    </section>
  );
}
