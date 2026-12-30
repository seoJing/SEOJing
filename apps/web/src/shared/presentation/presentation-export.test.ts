import { describe, expect, it } from "vitest";
import { buildPresentationExportManifest } from "./presentation-export";
import { buildNativeTtsArticleManifest } from "../tts/tts-artifacts";
import type { DocumentNode, NativeArticle } from "../content/native-document";
const paragraph = (
  text: string,
  type = "paragraph",
  level = 2,
): DocumentNode => ({
  type,
  attrs: { level },
  content: [{ type: "text", text }],
});
const article = (...content: DocumentNode[]): NativeArticle => ({
  title: "문서 제목",
  slug: "study/backend/day1",
  document: { type: "doc", content },
});

describe("native PPTX export", () => {
  it("uses the article title and keeps a short preface as a single slide", () => {
    const result = buildPresentationExportManifest(
      article(paragraph("첫 문장입니다. 다음 문장입니다.")),
    );
    expect(result.scenes).toMatchObject([
      {
        title: "문서 제목",
        kind: "title",
        summary: "첫 문장입니다.",
        bullets: ["다음 문장입니다."],
        sourceHeadingId: null,
      },
    ]);
    expect(result.pptx).toMatchObject({
      fileName: "study__backend__day1.pptx",
      slideCount: 1,
    });
  });
  it("links speaker notes and narration by the actual heading id without interpreting markdown", () => {
    const input = article(
      paragraph("문서 제목", "heading", 1),
      paragraph("소개"),
      paragraph("개요", "heading", 1),
      {
        type: "bulletList",
        content: ["A", "B"].map((text) => ({
          type: "listItem",
          content: [paragraph(text)],
        })),
      },
      paragraph("개요", "heading"),
      paragraph("## 숨김", "codeBlock"),
      paragraph("결론", "heading", 3),
      paragraph("## 실제 텍스트 <pre><code>"),
    );
    const result = buildPresentationExportManifest(input);
    expect(result.ttsCacheKey).toBe(
      buildNativeTtsArticleManifest(input).cacheKey,
    );
    expect(result.scenes).toMatchObject([
      {
        kind: "title",
        tts: {
          kind: "summary-2m",
          transcriptPath: "/tts-artifacts/study/backend/day1/summary-2m.txt",
        },
      },
      {
        title: "개요",
        bullets: ["A", "B"],
        pptx: { layoutHint: "bullets" },
        tts: {
          sectionId: "개요-2",
          transcriptPath: "/tts-artifacts/study/backend/day1/section-001.txt",
        },
      },
      {
        sourceHeadingId: "개요-4",
        pptx: { layoutHint: "code", code: "## 숨김" },
        tts: null,
      },
      {
        title: "결론",
        summary: "## 실제 텍스트 <pre><code>",
        tts: { sectionId: "결론-6" },
        pptx: { layoutHint: "section" },
      },
    ]);
    expect(result.scenes[2]?.speakerScript).not.toContain("숨김");
  });
  it("preserves an image caption but never fetches it", () => {
    const input = article(paragraph("그림", "heading"), {
      type: "image",
      attrs: { caption: "구조도", src: "/diagram.png" },
    });
    expect(buildPresentationExportManifest(input).scenes[1]).toMatchObject({
      pptx: { layoutHint: "image", notes: "그림 구조도" },
      summary: "구조도",
    });
  });
});
