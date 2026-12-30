"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  IconAction,
  SegmentedControl,
  ReadingProgress,
} from "@app/design-system";
import {
  IoArrowBack,
  IoEaselOutline,
  IoChatbubbleOutline,
  IoLinkOutline,
  IoSearchOutline,
  IoCheckmark,
} from "react-icons/io5";
import { CommentModal } from "@/widgets/comment/CommentModal";
import { SearchHighlight } from "@/widgets/search-highlight/SearchHighlight";
import { SaveButton } from "@/features/blog/SaveButton";
import {
  observeReadingPosition,
  restoreProgress,
} from "@/shared/content/reading-position";
import {
  markAsRead,
  updateReadProgress,
} from "@/widgets/recently-read/recently-read.utils";

import {
  readingSizes as sizes,
  type ReadingSize as Size,
} from "@/features/blog/reading-size";
const PresentationView = lazy(async () => ({
  default: (await import("@/widgets/presentation")).PresentationView,
}));
const preference = "seojing-reader-size";
type Panel = "size" | "search" | "comments" | "presentation" | "copy";

function initialSize(): Size {
  try {
    const stored = window.localStorage.getItem(preference);
    return sizes.find((item) => item.id === stored)?.id ?? "normal";
  } catch {
    return "normal";
  }
}

export function ArticleToolbar({
  slug,
  title,
  cover,
}: {
  slug: string;
  title: string;
  cover?: string;
}) {
  const router = useRouter();
  const href = "/blog/" + slug;
  const [panel, setPanel] = useState<Panel>();
  const [progress, setProgress] = useState(0);
  const [size, setSize] = useState<Size>(initialSize);
  const [copied, setCopied] = useState(false);
  const toolbar = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const timer = useRef<number | undefined>(undefined);

  function close() {
    setPanel(undefined);
    trigger.current?.focus();
  }
  function toggle(next: Panel, button: HTMLButtonElement) {
    trigger.current = button;
    button.focus({ preventScroll: true });
    setPanel((prev) => (prev === next ? undefined : next));
  }
  useEffect(() => {
    if (!panel || panel === "presentation" || panel === "comments") return;
    function dismiss(event: PointerEvent) {
      if (!toolbar.current?.contains(event.target as Node)) setPanel(undefined);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.isComposing) close();
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [panel]);

  useEffect(() => {
    const article = toolbar.current
      ?.closest(".journal-reader")
      ?.querySelector<HTMLElement>("[data-article-surface]");
    if (!article) return;
    articleRef.current = article;
    markAsRead(href, title);

    restoreProgress(article);
    const unsubscribe = observeReadingPosition(
      article,
      ({ percent, heading }) => {
        setProgress(percent);
        updateReadProgress(href, percent, heading);
      },
    );
    return () => {
      clearTimeout(timer.current);
      unsubscribe();
    };
  }, [href, title]);

  useEffect(() => {
    if (articleRef.current) articleRef.current.dataset.size = size;
  }, [href, size]);

  function changeSize(next: Size) {
    setSize(next);
    try {
      localStorage.setItem(preference, next);
    } catch {
      /* Keep the session setting. */
    }
  }

  async function copy(link: HTMLButtonElement) {
    trigger.current = link;
    try {
      await navigator.clipboard.writeText(new URL(href, location.origin).href);
      setPanel(undefined);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setPanel("copy");
    }
  }

  return (
    <>
      <ReadingProgress label="본문 읽기 진행률" value={progress} />
      <div
        className="journal-tools"
        ref={toolbar}
        role="group"
        aria-label="글 도구"
      >
        <SaveButton href={href} />
        <IconAction
          label="링크 복사"
          onClick={(e) => void copy(e.currentTarget)}
        >
          {copied ? <IoCheckmark /> : <IoLinkOutline />}
        </IconAction>
        <IconAction
          label="글자 크기"
          aria-expanded={panel === "size"}
          onClick={(e) => toggle("size", e.currentTarget)}
        >
          가
        </IconAction>
        <IconAction
          label="본문 검색"
          aria-expanded={panel === "search"}
          onClick={(e) => toggle("search", e.currentTarget)}
        >
          <IoSearchOutline />
        </IconAction>
        <IconAction
          aria-haspopup="dialog"
          label="프레젠테이션"
          onClick={(e) => toggle("presentation", e.currentTarget)}
        >
          <IoEaselOutline />
        </IconAction>
        <IconAction
          aria-haspopup="dialog"
          label="댓글"
          onClick={(e) => toggle("comments", e.currentTarget)}
        >
          <IoChatbubbleOutline />
        </IconAction>
        <IconAction label="뒤로가기" onClick={() => router.back()}>
          <IoArrowBack />
        </IconAction>
        {copied && (
          <span className="journal-message" role="status">
            링크를 복사했어요.
          </span>
        )}
        {panel === "size" && (
          <div className="journal-popover">
            <SegmentedControl
              label="본문 글자 크기"
              value={size}
              onChange={changeSize}
              options={sizes}
            />
          </div>
        )}
        {panel === "search" && (
          <div className="journal-popover">
            <SearchHighlight
              containerSelector="[data-article-content]"
              onClose={close}
            />
          </div>
        )}
        {panel === "copy" && (
          <div className="journal-popover">
            <input
              aria-label="복사할 주소"
              readOnly
              autoFocus
              value={new URL(href, location.origin).href}
              onFocus={(e) => e.currentTarget.select()}
            />
          </div>
        )}
      </div>
      <CommentModal open={panel === "comments"} onClose={close} slug={slug} />
      {panel === "presentation" && (
        <Suspense
          fallback={
            <span className="journal-message" role="status">
              발표 화면을 여는 중…
            </span>
          }
        >
          <PresentationView
            slug={slug}
            title={title}
            cover={cover}
            articleRef={articleRef}
            onClose={close}
          />
        </Suspense>
      )}
    </>
  );
}
