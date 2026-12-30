"use client";

import { useEffect, useRef, useState } from "react";
import { observeReadingPosition } from "./reading-position";
import type { ArticleOutlineGroup } from "./native-document";

export function ArticleOutline({ groups }: { groups: ArticleOutlineGroup[] }) {
  const nav = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<string>();

  useEffect(() => {
    const article = nav.current
      ?.closest(".journal-reader")
      ?.querySelector<HTMLElement>("[data-article-surface]");
    if (!article) return;
    return observeReadingPosition(article, ({ heading }) =>
      setCurrent(heading),
    );
  }, [groups]);

  function link({ id, text }: { id: string; text: string }) {
    return (
      <a
        href={`#${encodeURIComponent(id)}`}
        data-toc-target={id}
        aria-current={current === id ? "location" : undefined}
        onClick={() => setOpen(false)}
      >
        {text}
      </a>
    );
  }

  return (
    <nav className="article-outline" aria-label="이 글의 목차" ref={nav}>
      <p>이 글의 목차</p>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="outline-items"
        onClick={() => setOpen(!open)}
      >
        목차 <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <ul data-open={open} id="outline-items">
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
