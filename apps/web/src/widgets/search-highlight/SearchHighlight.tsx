"use client";

import { useEffect, useRef, useState } from "react";
import { IconAction } from "@app/design-system";
import { IoChevronUp, IoChevronDown, IoClose } from "react-icons/io5";

interface SearchHighlightProps {
  containerSelector: string;
  onClose: () => void;
}

const all = "sj-find";
const current = "sj-current";
const skip =
  "script,style,button,select,textarea,[hidden],[aria-hidden=true],[data-article-quiz]";
const boundary = "p,h1,h2,h3,h4,h5,h6,li,td,th,pre,figcaption,blockquote,div";

/** Include terms spanning a bold span or a syntax token without changing React's text nodes. */
export function matchingRanges(container: Element, query: string) {
  const ranges: Range[] = [];
  if (!query.trim()) return ranges;
  const keyword = new RegExp(
    query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    "giu",
  );
  let group: Element | null = null;
  let text = "";
  let chunks: { node: Text; offset: number }[] = [];
  function flush() {
    let i = 0;
    for (const match of text.matchAll(keyword)) {
      const start = match.index;
      const end = start + match[0].length;
      while (chunks[i + 1] && chunks[i + 1]!.offset <= start) i++;
      const from = chunks[i]!;
      while (chunks[i + 1] && chunks[i + 1]!.offset < end) i++;
      const to = chunks[i]!;
      const range = document.createRange();
      range.setStart(from.node, start - from.offset);
      range.setEnd(to.node, end - to.offset);
      ranges.push(range);
    }
    text = "";
    chunks = [];
  }
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || parent.closest(skip) || !node.nodeValue) continue;
    const block = parent.closest(boundary);
    if (group !== block) {
      flush();
      group = block;
    }
    chunks.push({ node: node as Text, offset: text.length });
    text += node.nodeValue;
  }
  flush();
  return ranges;
}

export function SearchHighlight({
  containerSelector,
  onClose,
}: SearchHighlightProps) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Range[]>([]);
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const registry =
    typeof Highlight === "undefined" ? undefined : window.CSS?.highlights;

  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const container = document.querySelector(containerSelector);
      const found = container ? matchingRanges(container, query) : [];
      setMatches(found);
      setIndex(0);
      if (registry) registry.set(all, new Highlight(...found));
    }, 160);
    return () => {
      clearTimeout(timer);
      registry?.delete(all);
    };
  }, [query, containerSelector, registry]);

  useEffect(() => {
    const range = matches[index];
    if (!range) return;
    const selection = window.getSelection();
    if (registry) {
      const active = new Highlight(range);
      active.priority = 1;
      registry.set(current, active);
    } else {
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    const rect = range.getBoundingClientRect?.();
    if (rect) {
      window.scrollBy({
        top: rect.top + rect.height / 2 - window.innerHeight / 2,
        behavior: "instant",
      });
    } else {
      range.startContainer.parentElement?.scrollIntoView?.({ block: "center" });
    }
    return () => {
      registry?.delete(current);
      if (
        !registry &&
        selection?.rangeCount &&
        selection.getRangeAt(0) === range
      )
        selection.removeAllRanges();
    };
  }, [matches, index, registry]);

  function go(offset: number) {
    if (matches.length)
      setIndex((i) => (i + offset + matches.length) % matches.length);
  }

  return (
    <div className="journal-find">
      <style>{`::highlight(sj-find) { background-color: var(--sj-color-lemon-icing); color: #1a1916; }
::highlight(sj-current) { background-color: var(--sj-color-highlight); color: #1a1916; }`}</style>
      <input
        ref={input}
        type="text"
        value={query}
        maxLength={160}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter") {
            e.preventDefault();
            go(e.shiftKey ? -1 : 1);
          }
        }}
        aria-label="본문에서 찾기"
        placeholder="본문에서 찾기"
      />
      {query.trim() && (
        <span role="status">
          {matches.length ? index + 1 + "/" + matches.length : "결과 없음"}
        </span>
      )}
      <IconAction
        label="이전"
        disabled={!matches.length}
        onClick={() => go(-1)}
      >
        <IoChevronUp />
      </IconAction>
      <IconAction label="다음" disabled={!matches.length} onClick={() => go(1)}>
        <IoChevronDown />
      </IconAction>
      <IconAction label="닫기" onClick={onClose}>
        <IoClose />
      </IconAction>
    </div>
  );
}
