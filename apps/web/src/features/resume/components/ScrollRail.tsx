"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { fmt, ui } from "@/features/resume/content/site";
import { scrollToY } from "@/features/resume/lib/lenis";

type Item = { top: number; frac: number; label: string; major: boolean };

const SELECTOR =
  "#profile, #projects, #cases, #footer-wrap, #profile h3, #projects article h3, #doc-wrap h2:not(.sr-only)";
const TICKS = 72; // 배경 눈금 수
const LINE_W = 84; // 선 요소 너비(px). 평소엔 scaleX로 줄여 두고 물결 때 늘린다
const BASE_MINOR = 9;
const BASE_MAJOR = 22;
const BULGE = 52; // 커서 근처에서 늘어나는 최대 길이
const SIGMA = 58; // 물결 폭(px)

const clean = (s: string | null) =>
  (s ?? "").replace(/\s+/g, " ").replace(/\.$/, "").trim().slice(0, 30);

type Line = { el: HTMLElement; y: number; base: number; item: number };

/**
 * 본문 스크롤바 겸 바로가기. 오른쪽에 가로선이 늘어서 있고,
 * 마우스 위치에서 물결치듯 길어진다. 굵은 선은 본문 위치이고 호버하면 이름이 뜨며, 누르면 그 위치로 이동한다.
 */
export function ScrollRail() {
  const pathname = usePathname();
  const wrap = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [hover, setHover] = useState(-1);
  const maxRef = useRef(1);
  const hoverRef = useRef(-1);
  const itemsRef = useRef<Item[]>([]);
  const s = useRef({
    my: 0,
    a: 0,
    ta: 0,
    H: 0,
    raf: 0,
    lines: [] as Line[],
    reduce: false,
  });

  const scan = useCallback(() => {
    const root = document.documentElement;
    const max = Math.max(1, root.scrollHeight - window.innerHeight);
    maxRef.current = max;
    const list: Omit<Item, "frac">[] = [
      { top: 0, label: ui.rail.top, major: true },
    ];
    for (const el of document.querySelectorAll<HTMLElement>(SELECTOR)) {
      const major = el.id in ui.rail.sections || el.tagName === "H2";
      const label = ui.rail.sections[el.id] ?? clean(el.textContent);
      if (!label) continue;
      const top = Math.min(
        Math.max(el.getBoundingClientRect().top + window.scrollY - 96, 0),
        max,
      );
      list.push({ top, label, major });
    }
    list.sort((a, b) => a.top - b.top);
    const out: Item[] = [];
    for (const it of list) {
      const last = out[out.length - 1];
      if (last && it.top - last.top < 6) {
        if (it.major && !last.major) out[out.length - 1] = { ...it, frac: 0 };
        continue;
      }
      out.push({ ...it, frac: 0 });
    }
    for (const it of out) it.frac = it.top / max;
    itemsRef.current = out;
    if (hoverRef.current >= 0) {
      hoverRef.current = -1;
      setHover(-1);
      if (wrap.current) delete wrap.current.dataset.cursor;
    }
    setItems(out.length > 1 && max > 400 ? out : []);
  }, []);

  // 구조가 바뀔 때마다 다시 계산
  // biome-ignore lint/correctness/useExhaustiveDependencies: 경로가 바뀌면 다시 훑는다
  useEffect(() => {
    const frame = requestAnimationFrame(scan);
    const t1 = setTimeout(scan, 500);
    const t2 = setTimeout(scan, 1800);
    const ro = new ResizeObserver(scan);
    ro.observe(document.body);
    window.addEventListener("resize", scan);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(t1);
      clearTimeout(t2);
      ro.disconnect();
      window.removeEventListener("resize", scan);
    };
  }, [scan, pathname]);

  // 선 목록 캐시 + 현재 위치 표시 (항목이 바뀌면 다시 잰다)
  // biome-ignore lint/correctness/useExhaustiveDependencies: items가 바뀌면 선 DOM이 바뀐다
  useEffect(() => {
    const w = wrap.current;
    if (!w) return;
    const st = s.current;
    st.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const measure = () => {
      st.H = w.clientHeight;
      st.lines = [...w.querySelectorAll<HTMLElement>("[data-line]")].map(
        (el) => ({
          el,
          y: Number(el.dataset.frac) * st.H,
          base: Number(el.dataset.base) / LINE_W,
          item: Number(el.dataset.i),
        }),
      );
    };
    const place = () => {
      const p = window.scrollY / maxRef.current;
      const clamped = Math.min(Math.max(p, 0), 1);
      if (bar.current)
        bar.current.style.transform = `translateY(${clamped * st.H}px)`;
      // 현재 구간의 굵은 선 강조
      let active = 0;
      itemsRef.current.forEach((it, i) => {
        if (it.major && it.top <= window.scrollY + 140) active = i;
      });
      for (const l of st.lines) {
        if (l.item >= 0) l.el.toggleAttribute("data-active", l.item === active);
      }
    };
    measure();
    place();
    for (const l of st.lines) l.el.style.transform = `scaleX(${l.base})`;
    const ro = new ResizeObserver(() => {
      measure();
      place();
    });
    ro.observe(w);
    window.addEventListener("scroll", place, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", place);
    };
  }, [items]);

  const tick = useCallback(function animate(t: number) {
    const st = s.current;
    st.a += (st.ta - st.a) * 0.14;
    if (Math.abs(st.ta - st.a) < 0.003) st.a = st.ta;
    for (const l of st.lines) {
      const d = l.y - st.my;
      const g = Math.exp(-(d * d) / (2 * SIGMA * SIGMA)) * st.a;
      // 커서를 따라 퍼지는 잔물결
      const ripple = st.reduce
        ? 1
        : 0.86 + 0.14 * Math.sin(t / 150 - l.y * 0.11);
      const sx = l.base + (g * ripple * BULGE) / LINE_W;
      l.el.style.setProperty("transform", `scaleX(${sx})`);
      l.el.style.setProperty("opacity", String(Math.min(1, 0.55 + g * 0.6)));
    }
    st.raf = st.a === 0 && st.ta === 0 ? 0 : requestAnimationFrame(animate);
  }, []);

  const kick = () => {
    if (!s.current.raf) s.current.raf = requestAnimationFrame(tick);
  };

  useEffect(() => () => cancelAnimationFrame(s.current.raf), []);

  const move = (e: React.PointerEvent) => {
    const w = wrap.current;
    if (!w) return;
    const st = s.current;
    const r = w.getBoundingClientRect();
    st.my = e.clientY - r.top;
    st.ta = 1;
    // 가장 가까운 굵은 선(±9px)을 호버로 본다
    let best = -1;
    let bd = 9;
    itemsRef.current.forEach((it, i) => {
      if (!it.major) return;
      const d = Math.abs(it.frac * st.H - st.my);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best !== hoverRef.current) {
      hoverRef.current = best;
      setHover(best);
      w.dataset.cursor = best >= 0 ? ui.cursor.go : "";
    }
    kick();
  };

  const leave = () => {
    s.current.ta = 0;
    hoverRef.current = -1;
    setHover(-1);
    if (wrap.current) wrap.current.dataset.cursor = "";
    kick();
  };

  const click = (e: React.MouseEvent) => {
    const w = wrap.current;
    if (!w) return;

    const hovered = itemsRef.current[hoverRef.current];
    if (hovered) return scrollToY(hovered.top);
    // 선 사이를 누르면 스크롤바처럼 그 비율 위치로 이동
    const r = w.getBoundingClientRect();
    scrollToY(((e.clientY - r.top) / r.height) * maxRef.current);
  };

  if (items.length === 0) return null;

  const popover = hover >= 0 ? items[hover] : null;

  return (
    <nav
      aria-label={ui.rail.aria}
      className="pointer-events-none fixed top-1/2 right-0 z-60 hidden h-[min(72vh,640px)] w-28 -translate-y-1/2 lg:block"
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: 포인터 전용 보조 스크롤바. 키보드는 아래 숨은 버튼 목록 사용 */}
      <div
        ref={wrap}
        onPointerMove={move}
        onPointerLeave={leave}
        onClick={click}
        onKeyDown={undefined}
        className="pointer-events-auto absolute inset-y-0 right-0 w-20 cursor-pointer touch-none"
      >
        {Array.from({ length: TICKS }, (_, i) => {
          const frac = i / (TICKS - 1);
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: 고정 눈금
              key={i}
              data-line
              data-i={-1}
              data-frac={frac}
              data-base={BASE_MINOR}
              style={{ top: `${frac * 100}%`, width: LINE_W }}
              className="absolute right-3 block h-px origin-right bg-app-fg/35"
            />
          );
        })}
        {items.map((it, i) =>
          it.major ? (
            <span
              key={`${it.label}-${i}`}
              data-line
              data-i={i}
              data-frac={it.frac}
              data-base={BASE_MAJOR}
              style={{ top: `${it.frac * 100}%`, width: LINE_W }}
              className="absolute right-3 -mt-px block h-0.5 origin-right bg-app-fg data-active:bg-app-primary"
            />
          ) : (
            <span
              key={`${it.label}-${i}`}
              data-line
              data-i={-1}
              data-frac={it.frac}
              data-base={BASE_MINOR + 5}
              style={{ top: `${it.frac * 100}%`, width: LINE_W }}
              className="absolute right-3 block h-px origin-right bg-app-fg/70"
            />
          ),
        )}
        {/* 현재 스크롤 위치 */}
        <div
          ref={bar}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 left-0"
        >
          <span className="absolute right-0 -mt-[3px] block h-1.5 w-1.5 rounded-full bg-app-accent" />
        </div>
      </div>
      {popover && (
        <div
          aria-hidden="true"
          style={{ top: `${popover.frac * 100}%` }}
          className="pointer-events-none absolute right-14 -translate-y-1/2 rounded-full bg-app-fg px-3.5 py-1.5 font-mono text-xs whitespace-nowrap text-app-bg shadow-resume-paper"
        >
          {popover.label}
        </div>
      )}
      <ul className="sr-only">
        {items
          .filter((it) => it.major)
          .map((it) => (
            <li key={`${it.label}-${it.top}`}>
              <button type="button" onClick={() => scrollToY(it.top)}>
                {fmt(ui.rail.goTo, { label: it.label })}
              </button>
            </li>
          ))}
      </ul>
    </nav>
  );
}
