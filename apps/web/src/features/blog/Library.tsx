"use client";

import { LinkStrip } from "@app/design-system";
import { useState } from "react";
import { Button, Story } from "@app/design-system";
import { formatDateOnly } from "@app/utils";
import {
  useReadPosts,
  useSavedPosts,
  continueHref,
  clearReadPosts,
} from "@/widgets/recently-read/recently-read.utils";
import type { Post } from "./archive";
import { SaveButton } from "./SaveButton";

export function Library({ posts, recent }: { posts: Post[]; recent: boolean }) {
  const saved = useSavedPosts();
  const history = useReadPosts();
  const [error, setError] = useState(false);
  const byHref = new Map(posts.map((post) => [post.href, post]));
  const entries = (recent ? history.map((p) => p.href) : saved).flatMap(
    (href) => byHref.get(href) ?? [],
  );
  return (
    <section className="journal-library">
      <h1>읽기 목록</h1>
      <LinkStrip className="journal-tabs" label="내 글 목록">
        <a href="/blog?view=saved" aria-current={!recent ? "page" : undefined}>
          저장한 글{" "}
          <span>{saved.filter((href) => byHref.has(href)).length}</span>
        </a>
        <a href="/blog?view=recent" aria-current={recent ? "page" : undefined}>
          최근 읽은 글
        </a>
      </LinkStrip>
      <div className="journal-library__notice">
        <p>이 브라우저에만 기록돼요.</p>
        {recent && history.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setError(!clearReadPosts())}
          >
            읽은 기록 지우기
          </Button>
        )}
      </div>
      {error && <p role="alert">기록을 지울 수 없어요.</p>}
      {entries.length === 0 && (
        <div className="journal-empty">
          <h2>{recent ? "최근에 읽은 글이 없어요." : "저장한 글이 없어요."}</h2>
          <p>
            {recent
              ? "읽던 글을 여기서 이어 읽을 수 있어요."
              : "글 옆의 책갈피를 누르면 여기에 모여요."}
          </p>
          <a href="/blog">전체 글 보기 →</a>
        </div>
      )}
      <div className="journal-rows">
        {entries.map((post) => {
          const read = history.find((row) => row.href === post.href);
          return (
            <Story
              key={post.href}
              href={read ? continueHref(read) : post.href}
              title={post.title}
              description={post.description}
              meta={
                <>
                  {post.topic} · {formatDateOnly(post.date)}{" "}
                  {read?.progress ? (
                    <b>
                      {read.progress === 100
                        ? "완독"
                        : read.progress + "% · 이어 읽기"}
                    </b>
                  ) : null}
                </>
              }
              action={<SaveButton href={post.href} title={post.title} />}
            />
          );
        })}
      </div>
    </section>
  );
}
