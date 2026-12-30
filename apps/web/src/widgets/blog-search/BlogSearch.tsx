"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog, IconAction, Button } from "@app/design-system";
import { IoClose, IoSearchOutline } from "react-icons/io5";
import { matchingPosts, postsFromTree } from "@/features/blog/archive";

import { usePublicIndex } from "@/features/blog/usePublicIndex";

export function BlogSearch({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const { state, retry } = usePublicIndex();
  const posts = useMemo(
    () => (state.status === "ready" ? postsFromTree(state.tree) : []),
    [state],
  );

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    input.current?.focus();
    return () => modal.close();
  }, []);
  const results = matchingPosts(posts, { q: query });
  const term = query.trim();

  function dismiss() {
    dialog.current?.close();
    onClose();
  }
  return (
    <Dialog
      ref={dialog}
      className="journal-search"
      aria-label="블로그 검색"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          dismiss();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <form id="all-results" role="search" action="/blog">
        <IoSearchOutline aria-hidden />
        <input
          ref={input}
          name="q"
          value={query}
          maxLength={160}
          onChange={(e) => setQuery(e.target.value)}
          type="search"
          autoComplete="off"
          aria-label="글 검색"
          placeholder="제목, 설명, 태그로 검색"
        />
        <IconAction label="검색 닫기" onClick={dismiss}>
          <IoClose />
        </IconAction>
      </form>
      <p role="status">
        {state.status === "error" ? (
          <>
            검색 목록을 불러오지 못했어요.{" "}
            <Button variant="secondary" onClick={retry}>
              다시 시도
            </Button>
          </>
        ) : state.status === "loading" ? (
          "글 목록을 불러오는 중…"
        ) : !term ? (
          "최근 글"
        ) : results.length ? (
          results.length + "편을 찾았어요."
        ) : (
          "일치하는 글이 없어요."
        )}
      </p>
      <ul>
        {results.slice(0, 6).map((post) => (
          <li key={post.href}>
            <a href={post.href}>
              <small>{post.topic}</small>
              {post.title}
            </a>
          </li>
        ))}
      </ul>
      {term && (
        <Button type="submit" form="all-results" variant="secondary">
          검색 결과 전체 보기
        </Button>
      )}
    </Dialog>
  );
}
