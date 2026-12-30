"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cssToRgb } from "../color.js";
import { prefersReducedMotion } from "../gsap.js";
// The renderer and solver are already on the base branch (#73).
import { exitEdge, returnOffset, type Edge } from "../peel-flight.js";
import { PeelGL } from "../peel-gl.js";
import { PeelSim } from "../peel-sim.js";

type Props = {
  /** 노트에 담길 내용(카드 등). 호버할 때 한 장의 텍스처로 캡처되어 3D 메시에 입혀집니다. */
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** 평소 그림자 판의 모서리 반경 (노트 모서리와 맞추세요) */
  radius?: string;
  /** 접착 세기 배수. 클수록 잘 안 떨어집니다 */
  adhesion?: number;
  /** 윗변에서 접착면이 차지하는 높이 비율 */
  glue?: number;
  /** 커서 라벨 */
  cursor?: string;
  hint?: string;
  restickLabel?: string;
  revealLabel?: string;
  peelable?: boolean;
  /** 지정하면 완전히 떨어진 뒤 다시 붙이기 대신 표시됩니다. 키보드나 터치로도 열 수 있습니다. */
  revealedContent?: React.ReactNode;
};

type Tex = { canvas: HTMLCanvasElement; key: string; at: number };

type Sess = {
  sim: PeelSim;
  gl: PeelGL;
  canvas: HTMLCanvasElement;
  verts: Float32Array;
  w: number;
  h: number;
  raf: number;
  last: number;
  acc: number;
  running: boolean;
  dragging: boolean;
  flying: boolean;
  shadow: number;
  removeListeners: () => void;
};

const NX = 20;
const NY = 20;
const viewportFor = (rect: DOMRect) => ({
  left: -rect.left,
  top: -rect.top,
  right: window.innerWidth - rect.left,
  bottom: window.innerHeight - rect.top,
});

/**
 * 윗부분의 두꺼운 접착 띠로만 붙어 있는 3D 포스트잇.
 * 어느 방향으로든 끌면, 당기는 하중이 접착력을 넘는 곳부터 접착이 풀리며(물리 시뮬레이션) 뜯깁니다.
 * - 살짝 당기고 놓으면 접착면이 다시 붙습니다.
 * - 충분히 뜯고 놓으면 뷰포트 밖으로 날아가 사라지고, 원래 자리 가운데에 "다시 붙이기" 버튼이 남습니다.
 *
 * 평소에는 DOM을 쓰고, 잡는 순간에만 노트와 그림자를 감싸는 WebGL 캔버스로 전환합니다.
 * 다시 붙으면 캔버스와 GL 컨텍스트를 제거합니다.
 */
export function StickyNote({
  children,
  className = "",
  style,
  radius = "18px",
  adhesion = 1,
  glue = 0.16,
  cursor = "뜯기",
  hint = "끌어서 뜯기",
  restickLabel = "다시 붙이기",
  revealLabel = "열기",
  peelable = true,
  revealedContent,
}: Props) {
  const [revealed, setRevealed] = useState(false);
  const [flight, setFlight] = useState<"idle" | "away" | "returning">("idle");
  const canReveal = !revealed && flight === "idle";
  const canPeel = peelable && canReveal;
  const edge = useRef<Edge | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLDivElement>(null);
  const tex = useRef<Tex | null>(null);
  const pending = useRef<Promise<Tex | null> | null>(null);
  const sess = useRef<Sess | null>(null);
  const cleanup = useRef<(() => void) | null>(null);
  const activePointer = useRef<number | null>(null);
  const suppress = useRef(false);
  const hasRevealedContent = useRef(revealedContent != null);

  useLayoutEffect(() => {
    hasRevealedContent.current = revealedContent != null;
  }, [revealedContent]);

  const texKey = () => {
    const el = flat.current;
    return `${el?.offsetWidth}x${el?.offsetHeight}|${document.documentElement.className}`;
  };

  /** 내용을 텍스처용 캔버스로 캡처 (호버 때 미리, 잡을 때 부족하면 즉시) */
  const warm = (returning = false) => {
    const el = flat.current;
    if (!el || (!canPeel && !returning) || sess.current) return pending.current;
    const key = texKey();
    if (
      tex.current &&
      tex.current.key === key &&
      performance.now() - tex.current.at < 60000
    )
      return null;
    if (pending.current) return pending.current;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    pending.current = import("modern-screenshot")
      .then(({ domToCanvas }) =>
        domToCanvas(el, { scale, style: { opacity: "1" } }),
      )
      .then((canvas) => {
        tex.current = { canvas, key, at: performance.now() };
        return tex.current;
      })
      .catch((err) => {
        console.warn("[StickyNote] 텍스처 캡처 실패", err);
        return null;
      })
      .finally(() => {
        pending.current = null;
      });
    return pending.current;
  };

  useEffect(() => () => cleanup.current?.(), []);

  /** 세션 정리: 캔버스와 GL 컨텍스트를 제거하고 평소 모습으로 */
  const finish = () => {
    const root = ref.current;
    const s = sess.current;
    if (s) {
      cancelAnimationFrame(s.raf);
      s.removeListeners();
      s.gl.destroy();
      s.canvas.remove();
    }
    sess.current = null;

    if (root) {
      delete root.dataset.peeling;
      delete root.dataset.peeled;
      root.style.removeProperty("--lift");
    }
    cleanup.current = null;
  };

  /** 안정된 매달림만 스크롤 때 다시 그린다. 비행은 프레임 루프에서 위치를 맞춘다. */
  const replace = () => {
    const s = sess.current;
    const root = ref.current;
    if (!s || !root || s.running) return;
    const rect = root.getBoundingClientRect();
    s.gl.place(rect.left, rect.top);
    s.gl.render(s.verts, s.shadow);
  };

  const onResize = () => {
    const s = sess.current;
    if (!s) return;
    s.gl.resize(
      window.innerWidth,
      window.innerHeight,
      Math.min(window.devicePixelRatio || 1, 2),
    );
    replace();
  };

  const loop = () => {
    const s = sess.current;
    if (!s || s.running) return;
    s.running = true;
    s.raf = requestAnimationFrame((now) => {
      s.last = now;
      tick(now);
    });
  };

  const tick = (now: number) => {
    const s = sess.current;
    const root = ref.current;
    if (!s || !root) return;
    // rAF 타임스탬프는 프레임 시작 시각이라 loop()가 기록한 시각보다 앞설 수 있다 → 음수가 되지 않게 한다
    s.acc += Math.min(Math.max((now - s.last) / 1000, 0), 1 / 20);
    s.last = now;
    // 고정 시간 간격으로 시뮬레이션(프레임이 느려도 결과가 같게)
    let guard = 0;
    while (s.acc >= 1 / 60 && guard++ < 3) {
      s.sim.step(1 / 60);
      s.acc -= 1 / 60;
    }
    const rect = root.getBoundingClientRect();
    s.gl.place(rect.left, rect.top);
    s.sim.fill(s.verts);
    const fallen = s.sim.isDetached;
    if (fallen && !s.dragging) {
      if (!s.flying) {
        s.flying = true;
        setFlight("away");
        if (hasRevealedContent.current) setRevealed(true);
      }
      const viewport = viewportFor(rect);
      const side = exitEdge(s.verts, s.w, s.h, viewport);
      if (side) {
        edge.current = side;
        finish();
        tex.current = null;
        return;
      }
    }
    const hanging = s.sim.isHanging;
    const k = s.sim.lift01;
    if (s.sim.disturbed || fallen || hanging) root.dataset.peeling = "";
    // 매달린 노트에는 기본 다시 붙이기만 허용하고, 뒤의 액션은 완전히 떨어진 뒤에 노출한다.
    if (!s.dragging && !s.sim.scripting && (fallen || hanging))
      root.dataset.peeled = "";
    else delete root.dataset.peeled;
    // 평평할 때는 DOM의 평소 그림자가, 들릴수록 이쪽 그림자가 서서히 나타난다. 떨어진 뒤에는 원래 자리의 그림자 판을 숨긴다
    root.style.setProperty("--lift", (fallen ? 1 : k).toFixed(3));
    s.shadow = fallen ? Math.max(k, 0.6) : hanging ? Math.max(k, 0.4) : k;
    s.gl.render(s.verts, s.shadow);
    if (!s.dragging && !fallen && !hanging && s.sim.settled) {
      finish();
      setFlight("idle");
      return;
    }
    if (hanging && s.sim.asleep) {
      // 매달린 종이가 안정되면 흐름을 멈춘다.
      s.running = false;
      return;
    }
    s.raf = requestAnimationFrame(tick);
  };

  const createSession = (
    root: HTMLDivElement,
    W: number,
    H: number,
    texture: HTMLCanvasElement,
  ) => {
    let canvas: HTMLCanvasElement | null = null;
    let gl: PeelGL | null = null;
    try {
      canvas = document.createElement("canvas");
      canvas.className = "sn-canvas";
      canvas.style.cssText =
        "position:fixed;left:0;top:0;pointer-events:none;z-index:45;";
      canvas.hidden = true;
      document.body.appendChild(canvas);
      const sim = new PeelSim({
        w: W,
        h: H,
        nx: NX,
        ny: NY,
        adhesion,
        glueFrac: glue,
      });
      gl = new PeelGL(
        canvas,
        texture,
        W,
        H,
        window.innerWidth,
        window.innerHeight,
        Math.min(window.devicePixelRatio || 1, 2),
        NX,
        NY,
        glue,
      );
      const [r, g, b] = cssToRgb(
        getComputedStyle(root).getPropertyValue("--note-2").trim() || "#ffb060",
      );
      gl.setPaper(r, g, b);
      sess.current = {
        sim,
        gl,
        canvas,
        w: W,
        h: H,
        verts: new Float32Array(NX * NY * 8),
        raf: 0,
        last: 0,
        acc: 0,
        running: false,
        dragging: false,
        flying: false,
        shadow: 0,
        removeListeners: () => {
          window.removeEventListener("scroll", replace);
          window.removeEventListener("resize", onResize);
        },
      };
      window.addEventListener("scroll", replace, { passive: true });
      window.addEventListener("resize", onResize, { passive: true });
    } catch (err) {
      console.warn("[StickyNote] WebGL 초기화 실패", err);
      window.removeEventListener("scroll", replace);
      window.removeEventListener("resize", onResize);
      gl?.destroy();
      canvas?.remove();
      sess.current = null;
    }
    return sess.current;
  };

  const restick = async () => {
    const root = ref.current;
    if (!root || flight === "returning") return;
    const s = sess.current;
    setRevealed(false);
    if (s) {
      setFlight("returning");
      s.flying = false;
      s.sim.restick();
      delete root.dataset.peeled;
      loop();
      return;
    }
    const side = edge.current;
    if (!side) return; // 키보드·터치로 열었거나 모션 감소가 켜져 있으면 즉시 붙인다.
    setFlight("returning");
    edge.current = null;
    if (!prefersReducedMotion()) {
      const texture = (await warm(true)) ?? tex.current;
      const flatEl = flat.current;
      if (!flatEl || ref.current !== root) return;
      const w = flatEl.offsetWidth;
      const h = flatEl.offsetHeight;
      const next =
        texture && w > 0 && h > 0
          ? createSession(root, w, h, texture.canvas)
          : null;
      if (next) {
        const start = returnOffset(
          side,
          w,
          h,
          viewportFor(root.getBoundingClientRect()),
        );
        next.sim.restick(start);
        cleanup.current = finish;
        loop();
        return;
      }
    }
    setFlight("idle");
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const root = ref.current;
    const flatEl = flat.current;
    if (
      !root ||
      !flatEl ||
      !canPeel ||
      activePointer.current !== null ||
      e.button !== 0 ||
      prefersReducedMotion()
    )
      return;
    const control = (e.target as HTMLElement).closest(
      "a, button, input, select, textarea, [contenteditable], [role=button]",
    );
    if (control && !control.matches(".sn-reveal")) return;
    // 매달려 있는 노트는 다시 잡아서 이어서 뜯을 수 있다. 떨어졌거나 다시 붙는 중에는 잡지 않는다(버튼으로만)
    const existing = sess.current;
    if (
      existing &&
      (existing.sim.isDetached || existing.sim.scripting || existing.dragging)
    )
      return;
    const pointerId = e.pointerId;
    activePointer.current = pointerId;
    if (!control) e.preventDefault(); // 버튼의 포커스와 클릭은 유지한다.
    const wait = warm();

    const W = flatEl.offsetWidth;
    const H = flatEl.offsetHeight;
    const rect0 = root.getBoundingClientRect();
    const x0 = e.clientX;
    const y0 = e.clientY;

    let lx = x0;
    let ly = y0;
    let moved = 0;
    let dead = false;
    if (existing) {
      // 이어서 뜯기: 지금 보이는 모양에서 가장 가까운 점을 잡는다
      existing.sim.grab(x0 - rect0.left, y0 - rect0.top);
      existing.dragging = true;
      delete root.dataset.peeled;
    }

    const ensure = () => {
      if (sess.current || !tex.current) return !!sess.current;
      const s = createSession(root, W, H, tex.current.canvas);
      if (!s) return false;
      s.sim.grab(x0 - rect0.left, y0 - rect0.top);
      s.dragging = true;
      return true;
    };

    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      lx = ev.clientX;
      ly = ev.clientY;
      moved = Math.max(moved, Math.hypot(ev.clientX - x0, ev.clientY - y0));
      sess.current?.sim.pull(ev.clientX - x0, ev.clientY - y0);
    };

    const removePointerListeners = () => {
      activePointer.current = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };

    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      dead = true;
      removePointerListeners();
      if (moved > 6) {
        // 뜯다가 놓은 손이 링크 클릭으로 처리되지 않게
        suppress.current = true;
        window.setTimeout(() => {
          suppress.current = false;
        }, 120);
      }
      const s = sess.current;
      if (!s) {
        cleanup.current = null;
        return;
      }
      s.dragging = false;
      s.sim.release();
      loop();
    };

    cleanup.current = () => {
      dead = true;
      if (activePointer.current === pointerId) removePointerListeners();
      finish();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);

    const begin = () => {
      if (dead) return;
      if (!ensure()) {
        cleanup.current?.();
        return;
      }
      // 텍스처가 늦게 준비돼 세션이 지금 시작됐다면, 그동안 지나간 포인터 이동을 즉시 반영한다
      sess.current?.sim.pull(lx - x0, ly - y0);
      loop();
    };
    if (tex.current && !wait) begin();
    else if (wait) wait.then(begin);
    else begin();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 포인터 전용 장식 인터랙션(뜯기). 내용은 그대로 접근 가능
    <div
      ref={ref}
      className={`sn ${className}`}
      data-cursor={canPeel ? cursor : ""}
      data-peelable={canPeel ? "" : undefined}
      data-revealed={revealed ? "" : undefined}
      data-away={flight === "away" ? "" : undefined}
      data-returning={flight === "returning" ? "" : undefined}
      data-hint={hint}
      style={{ "--sn-r": radius, ...style } as React.CSSProperties}
      onPointerEnter={() => {
        warm();
      }}
      onFocus={() => {
        warm();
      }}
      onPointerDown={onPointerDown}
      onClickCapture={(e) => {
        if (suppress.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <div ref={flat} className="sn-flat" inert={revealed || flight !== "idle"}>
        {children}
        {revealedContent != null && (
          <button
            type="button"
            className="sn-reveal"
            disabled={!canReveal}
            aria-hidden={revealed || undefined}
            onClick={() => {
              cleanup.current?.();
              setRevealed(true);
            }}
          >
            {revealLabel}
          </button>
        )}
      </div>
      {/* 노트가 떨어지고 나면 이 자리(노트 뒤)에 남는 슬롯과 "다시 붙이기" 버튼 */}
      <div className="sn-slot">
        {revealed && revealedContent}
        <button
          type="button"
          data-sn-restick=""
          onClick={restick}
          className="sn-restick"
        >
          {restickLabel}
        </button>
      </div>
    </div>
  );
}
