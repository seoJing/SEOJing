"use client";

import { useEffect, useRef, useState } from "react";
import {
  Button,
  CopyButton,
  Dialog,
  IconAction,
  SegmentedControl,
} from "@app/design-system";
import { IoChevronBack, IoChevronForward, IoClose } from "react-icons/io5";
import { blogUrl } from "@/shared/config/site";
import { loadPaperFonts } from "@/shared/lib/paper-canvas";
import type { Excerpt } from "./excerpt";
import { paintQuote, themes, type QuoteTheme } from "./paint";
import "./quote-dialog.css";

interface Props {
  title: string;
  slug: string;
  author: string;
  excerpts: Excerpt[];
  onClose: () => void;
}

export function QuoteDialog({ title, slug, author, excerpts, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const [index, setIndex] = useState(0);
  const [theme, setTheme] = useState<QuoteTheme>("paper");
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const current = excerpts[index]!;
  const url = blogUrl(slug);
  const link =
    url + (current.heading ? "#" + encodeURIComponent(current.heading) : "");

  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    const canvas = preview.current!;
    let stopped = false;
    loadPaperFonts()
      .then(() => {
        if (!stopped) setStatus(canvas.getContext("2d") ? "ready" : "failed");
      })
      .catch(() => {
        if (!stopped) setStatus("failed");
      });
    return () => {
      stopped = true;
      modal.close();
    };
  }, []);

  useEffect(() => {
    if (status === "ready" && preview.current)
      paintQuote(preview.current, {
        title,
        quote: current.text,
        url,
        author,
        theme,
      });
  }, [status, title, current, url, author, theme]);

  function save() {
    if (!preview.current) return;
    try {
      const link = document.createElement("a");
      link.download = slug.split("/").at(-1) + "-quote.png";
      link.href = preview.current.toDataURL("image/png");
      link.click();
    } catch {
      setStatus("failed");
    }
  }
  function close() {
    ref.current?.close();
    onClose();
  }
  return (
    <Dialog
      ref={ref}
      title="문장 카드"
      className="journal-quote-dialog"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      actions={
        <>
          <CopyButton
            value={
              "“" + current.text + "”\n— " + author + ", " + title + "\n" + link
            }
          >
            출처와 함께 복사
          </CopyButton>
          <Button
            variant="primary"
            size="sm"
            disabled={status !== "ready"}
            onClick={save}
          >
            PNG 저장
          </Button>
        </>
      }
    >
      <IconAction label="문장 카드 닫기" onClick={close}>
        <IoClose />
      </IconAction>
      <div className="journal-quote-dialog__choices">
        <SegmentedControl
          label="카드 색상"
          options={themes}
          value={theme}
          onChange={setTheme}
        />
        {excerpts.length > 1 && (
          <div>
            <IconAction
              size="sm"
              label="이전 문장"
              onClick={() =>
                setIndex((index - 1 + excerpts.length) % excerpts.length)
              }
            >
              <IoChevronBack />
            </IconAction>
            <span role="status">
              {index + 1} / {excerpts.length}
            </span>
            <IconAction
              size="sm"
              label="다음 문장"
              onClick={() => setIndex((index + 1) % excerpts.length)}
            >
              <IoChevronForward />
            </IconAction>
          </div>
        )}
      </div>
      <canvas
        ref={preview}
        role="img"
        aria-label={current.text + " — " + author}
        width={1080}
        height={1080}
        hidden={status === "failed"}
      />
      {status === "failed" ? (
        <p role="alert">
          카드 이미지를 만들 수 없어요. 아래에서 문장과 출처를 복사할 수 있어요.
        </p>
      ) : (
        <p>
          본문을 드래그해 직접 고를 수도 있어요. 180자를 넘는 내용은 말줄임표로
          줄여 표시합니다.
        </p>
      )}
    </Dialog>
  );
}
