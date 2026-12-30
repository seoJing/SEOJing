"use client";

import {
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  IoClipboardOutline,
  IoCheckmark,
  IoExpand,
  IoChevronDown,
  IoChevronForward,
} from "react-icons/io5";
import { cn } from "@app/utils";
import { IconAction, CodePanel, CodeViewer } from "@app/design-system";
import type { CodeBlockProps } from "./article.types";

/** HTML 태그 제거 + 엔티티 디코딩 → 순수 텍스트 */
function stripHtmlTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

type CodeSegment =
  | { type: "visible"; html: string }
  | { type: "hidden"; html: string };

const HIDDEN_START = /\/\/\s*@hidden-start/;
const HIDDEN_END = /\/\/\s*@hidden-end/;

/** HTML을 줄 단위로 분리하여 hidden 세그먼트 추출 */
function processHiddenSections(html: string): CodeSegment[] {
  const lines = html.split("\n");
  const segments: CodeSegment[] = [];
  let currentLines: string[] = [];
  let inHidden = false;

  const flush = (type: "visible" | "hidden") => {
    if (currentLines.length === 0) return;
    segments.push({ type, html: currentLines.join("\n") });
    currentLines = [];
  };

  for (const line of lines) {
    const text = stripHtmlTags(line);

    if (HIDDEN_START.test(text)) {
      flush("visible");
      inHidden = true;
      continue;
    }

    if (HIDDEN_END.test(text)) {
      flush("hidden");
      inHidden = false;
      continue;
    }

    currentLines.push(line);
  }

  flush(inHidden ? "hidden" : "visible");
  return segments;
}

// Retain the original UI entry point while sharing the reader with slides.
export { CodeViewer as FullscreenView } from "@app/design-system";

/**
 * 코드 블록을 렌더링한다.
 *
 * - `code` prop: HTML 문자열 모드 (shiki 등 하이라이터 출력)
 * - `children` prop: React 노드 모드 (CMS 문서의 코드 블록)
 *
 * 두 가지 모드 모두 복사/전체보기 기능을 지원하며,
 * 코드 가리기(hidden sections)는 `code` 모드에서만 동작한다.
 */
export function CodeBlock({
  code,
  language,
  plainText,
  className,
  children,
  ...props
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [revealedSections, setRevealedSections] = useState<Set<number>>(
    new Set(),
  );
  const codeRef = useRef<HTMLElement>(null);

  const isHtmlMode = code != null;

  const textContent = useMemo(() => {
    if (plainText) return plainText;
    if (isHtmlMode) return stripHtmlTags(code);
    return "";
  }, [plainText, isHtmlMode, code]);

  const segments = useMemo(
    () => (isHtmlMode ? processHiddenSections(code) : []),
    [isHtmlMode, code],
  );
  const hasHidden = segments.some((s) => s.type === "hidden");

  const handleCopy = useCallback(async () => {
    let text = textContent;
    if (!text && codeRef.current) {
      text = codeRef.current.textContent ?? "";
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyFailed(false);
    } catch {
      if (codeRef.current) {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(codeRef.current);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      setCopyFailed(true);
      return;
    }
    codeRef.current?.dispatchEvent(
      new CustomEvent("seojing:code-copy", {
        bubbles: true,
        detail: {
          language,
          copiedChars: text.length,
        },
      }),
    );
    setCopied(true);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 2000);
  }, [language, textContent]);

  const toggleReveal = useCallback((index: number) => {
    setRevealedSections((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }, []);

  const renderCodeBody = (): ReactNode => {
    if (!isHtmlMode) {
      return (
        <code ref={codeRef} className="font-mono">
          {children}
        </code>
      );
    }

    if (!hasHidden) {
      return (
        <code
          ref={codeRef}
          className="font-mono"
          dangerouslySetInnerHTML={{ __html: code }}
        />
      );
    }

    return (
      <code ref={codeRef} className="font-mono">
        {segments.map((segment, i) => {
          if (segment.type === "visible") {
            return (
              <span
                key={i}
                dangerouslySetInnerHTML={{ __html: segment.html }}
              />
            );
          }

          const isRevealed = revealedSections.has(i);
          return (
            <span key={i} className="block">
              <button
                type="button"
                onClick={() => toggleReveal(i)}
                className="my-1 flex w-full items-center gap-2 rounded bg-gray-800/60 px-3 py-1.5 text-xs text-gray-300 transition-colors hover:bg-gray-700/80 hover:text-gray-400"
              >
                {isRevealed ? (
                  <IoChevronDown className="size-3 shrink-0" />
                ) : (
                  <IoChevronForward className="size-3 shrink-0" />
                )}
                <span>클릭하여 코드 보기</span>
              </button>
              {isRevealed && (
                <span dangerouslySetInnerHTML={{ __html: segment.html }} />
              )}
            </span>
          );
        })}
      </code>
    );
  };

  const renderFullscreenCode = (): ReactNode => {
    if (!isHtmlMode) {
      return <code className="font-mono">{children}</code>;
    }
    return (
      <code className="font-mono" dangerouslySetInnerHTML={{ __html: code }} />
    );
  };

  return (
    <CodePanel
      className="sj-code-panel--article"
      data-code-block
      data-code-language={language}
      title={language && <span data-code-label>{language}</span>}
      meta={
        <>
          <span role="status">
            {copied
              ? "복사했어요"
              : copyFailed
                ? "선택한 코드를 복사해 주세요"
                : ""}
          </span>
          <IconAction
            size="sm"
            label="전체보기"
            aria-haspopup="dialog"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              setFullscreenOpen(true);
            }}
          >
            <IoExpand />
          </IconAction>
          <IconAction size="sm" label="코드 복사" onClick={handleCopy}>
            {copied ? <IoCheckmark /> : <IoClipboardOutline />}
          </IconAction>
        </>
      }
    >
      <pre tabIndex={0} className={cn("sj-code", className)} {...props}>
        {renderCodeBody()}
      </pre>

      {fullscreenOpen &&
        createPortal(
          <CodeViewer
            text={
              textContent ||
              (typeof children === "string" ? children : undefined)
            }
            language={language}
            onClose={() => setFullscreenOpen(false)}
          >
            {renderFullscreenCode()}
          </CodeViewer>,
          document.body,
        )}
    </CodePanel>
  );
}
