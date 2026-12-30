"use client";

import { useState, type ReactNode } from "react";
import { FullscreenDialog } from "./dialog.js";
import { Button } from "./button.js";
import { CopyButton } from "./copy-button.js";

export interface CodeViewerProps {
  children: ReactNode;
  onClose: () => void;
  language?: string;
  text?: string;
  rotate?: boolean;
  zIndex?: number;
}

/** A shared reading surface for code in articles and slides. Keep native text selection intact. */
export function CodeViewer({
  language,
  children,
  text,
  onClose,
  rotate = false,
  zIndex,
}: CodeViewerProps) {
  const [wrap, setWrap] = useState(false);
  return (
    <FullscreenDialog
      label="코드 전체 보기"
      className="sj-code-viewer"
      onDismiss={onClose}
      style={{ zIndex }}
    >
      <div className="sj-code-viewer__frame" data-rotate={rotate || undefined}>
        <header>
          <strong>{language || "코드"}</strong>
          <Button
            size="sm"
            aria-pressed={wrap}
            variant={wrap ? "primary" : "outline"}
            onClick={() => setWrap(!wrap)}
          >
            줄 바꿈
          </Button>
          {text && <CopyButton value={text}>코드 복사</CopyButton>}
          <Button size="sm" variant="ghost" onClick={onClose}>
            닫기 <kbd>Esc</kbd>
          </Button>
        </header>
        <pre tabIndex={0} data-wrap={wrap || undefined}>
          {children}
        </pre>
      </div>
    </FullscreenDialog>
  );
}
