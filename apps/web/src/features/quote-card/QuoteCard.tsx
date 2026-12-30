"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Button } from "@app/design-system";
import { articleExcerpts, selectedExcerpt, type Excerpt } from "./excerpt";

const QuoteDialog = lazy(async () => ({
  default: (await import("./QuoteDialog")).QuoteDialog,
}));

export function QuoteCard({
  title,
  slug,
  author,
}: {
  title: string;
  slug: string;
  author: string;
}) {
  const [selection, setSelection] = useState<Excerpt>();
  const [excerpts, setExcerpts] = useState<Excerpt[]>();
  const action = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const article = document.querySelector("[data-article-content]");
    if (!article || excerpts) return;
    let timer = 0;
    function readSelection() {
      clearTimeout(timer);
      timer = window.setTimeout(
        () => setSelection(selectedExcerpt(article!, window.getSelection())),
        100,
      );
    }
    document.addEventListener("selectionchange", readSelection);
    return () => {
      document.removeEventListener("selectionchange", readSelection);
      clearTimeout(timer);
    };
  }, [excerpts]);
  function open() {
    const article = document.querySelector("[data-article-content]");
    if (!article) return;
    const choices = articleExcerpts(article, selection);
    setExcerpts(choices.length ? choices : [{ text: title }]);
    window.getSelection()?.removeAllRanges();
  }
  function close() {
    setExcerpts(undefined);
    setSelection(undefined);
    action.current?.querySelector("button")?.focus({ preventScroll: true });
  }
  return (
    <div ref={action} className="journal-quote">
      <Button
        size="sm"
        variant="outline"
        onClick={open}
        leadingIcon={<span className="journal-quote__glyph">“</span>}
      >
        문장 카드 만들기
      </Button>
      {selection && !excerpts && (
        <Button
          variant="primary"
          className="journal-quote__floating"
          onMouseDown={(e) => e.preventDefault()}
          onClick={open}
        >
          선택한 문장으로 카드 만들기
        </Button>
      )}
      {excerpts && (
        <Suspense
          fallback={
            <p role="status" className="journal-message">
              문장 카드를 여는 중…
            </p>
          }
        >
          <QuoteDialog
            title={title}
            slug={slug}
            author={author}
            excerpts={excerpts}
            onClose={close}
          />
        </Suspense>
      )}
    </div>
  );
}
