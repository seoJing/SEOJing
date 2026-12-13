"use client";

import { useEffect, useRef, useState } from "react";
import type { ArticleOutlineGroup } from "./backend-article-document";

export function ArticleOutline({ groups }: { groups: ArticleOutlineGroup[] }) {
  const nav = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState<string>();

  useEffect(() => {
    const headings = groups
      .flatMap(({ id, children }) => [id, ...children.map((child) => child.id)])
      .map((id) => document.getElementById(id))
      .filter((heading) => heading !== null);
    let frame = 0;

    function update() {
      frame = 0;
      const first = headings[0];
      if (!nav.current?.offsetWidth || !first) return;
      const scroller = document.scrollingElement ?? document.documentElement;
      const maxScroll = scroller.scrollHeight - scroller.clientHeight;
      if (maxScroll > 0 && maxScroll - scroller.scrollTop <= 1) {
        setCurrent(headings.at(-1)?.id);
        return;
      }

      const line = parseFloat(getComputedStyle(first).scrollMarginTop) + 2;
      let active: string | undefined;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > line) break;
        active = heading.id;
      }
      setCurrent(active);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [groups]);

  function link({ id, text }: { id: string; text: string }) {
    return (
      <a
        href={`#${encodeURIComponent(id)}`}
        aria-current={current === id ? "location" : undefined}
      >
        {text}
      </a>
    );
  }

  return (
    <nav className="article-outline" aria-label="이 글의 목차" ref={nav}>
      <p className="mb-2 px-2 font-semibold text-foreground">목차</p>
      <ul>
        {groups.map((group) => (
          <li key={group.id}>
            {link(group)}
            {group.children.length > 0 && (
              <ul>
                {group.children.map((child) => (
                  <li key={child.id}>{link(child)}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
