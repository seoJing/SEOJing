"use client";
import { useState } from "react";
import { IconAction } from "@app/design-system";
import { IoBookmark, IoBookmarkOutline } from "react-icons/io5";
import {
  useSavedPosts,
  toggleSaved,
} from "@/widgets/recently-read/recently-read.utils";

export function SaveButton({ href, title }: { href: string; title?: string }) {
  const saved = useSavedPosts().includes(href);
  const [error, setError] = useState(false);
  const Icon = saved ? IoBookmark : IoBookmarkOutline;
  return (
    <>
      <IconAction
        label={(saved ? "저장 취소" : "글 저장") + (title ? " · " + title : "")}
        aria-pressed={saved}
        onClick={() => setError(!toggleSaved(href))}
      >
        <Icon />
      </IconAction>
      {error && (
        <span className="journal-message" role="alert">
          이 브라우저에서 저장할 수 없어요.
        </span>
      )}
    </>
  );
}
