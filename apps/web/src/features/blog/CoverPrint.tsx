"use client";

import { useRef, useState } from "react";
import { Button, PrintCover } from "@app/design-system";

export function CoverPrint({ slug }: { slug: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const seed = "/blog/" + slug;
  async function download() {
    const svg = container.current?.querySelector("svg");
    if (!svg) return;
    setBusy(true);
    setError(false);
    const source = new Blob([new XMLSerializer().serializeToString(svg)], {
      type: "image/svg+xml",
    });
    let url: string | undefined;
    try {
      url = URL.createObjectURL(source);
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 800;
      const context = canvas.getContext("2d");
      if (!context) throw new Error();
      context.drawImage(image, 0, 0, 1200, 800);
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = (slug.split("/").at(-1) || "paper") + "-cover.png";
      link.click();
    } catch {
      setError(true);
    } finally {
      if (url) URL.revokeObjectURL(url);
      setBusy(false);
    }
  }
  return (
    <div ref={container} className="journal-cover-print">
      <PrintCover seed={seed} label="자동으로 만든 표지 미리보기" />
      <Button
        disabled={!slug || busy}
        onClick={() => void download()}
        size="sm"
      >
        {busy ? "만드는 중…" : "PNG 내려받기"}
      </Button>
      {error && (
        <p role="alert">
          이미지를 저장할 수 없어요. 브라우저의 다운로드 설정을 확인해 주세요.
        </p>
      )}
    </div>
  );
}
