import { describe, expect, it } from "vitest";
import { buildNativeTtsArticleManifest } from "./tts-artifacts";
import { articleSections, firstWords } from "../content/article-sections";
import type { DocumentNode, NativeArticle } from "../content/native-document";

function make(...content: DocumentNode[]): NativeArticle {
  return {
    slug: "study/backend/day1",
    title: "백엔드 스터디 Day 1",
    document: { type: "doc", content },
  };
}
const text = (text: string) => ({ type: "text", text });
const p = (...content: DocumentNode[]) => ({ type: "paragraph", content });
const heading = (title: string, level = 2) => ({
  type: "heading",
  attrs: { level },
  content: [text(title)],
});

describe("CMS narration", () => {
  it("keeps the Korean inline text and the public heading anchors, even on repeats", () => {
    const input = make(
      heading("백엔드 스터디 Day 1", 1),
      p(text("글"), text("입니다.")),
      heading("요청 흐름"),
      p(text("브라우저"), text("가 요청합니다.")),
      heading("요청 흐름"),
      p(text("서버가 응답합니다.")),
    );
    const manifest = buildNativeTtsArticleManifest(input);
    expect(manifest.canonicalUrl).toBe(
      "https://seojing.com/blog/study/backend/day1",
    );
    expect(manifest.artifacts.map((x) => x.kind)).toEqual([
      "summary-2m",
      "core-5m",
      "section",
      "section",
    ]);
    expect(manifest.artifacts[0]).toMatchObject({
      id: "study__backend__day1__summary-2m",
      chunkId: "summary-2m",
      targetDurationSeconds: 120,
      status: "pending",
      audioPath: "/tts-artifacts/study/backend/day1/summary-2m.mp3",
      text: "글입니다. 요청 흐름 브라우저가 요청합니다. 요청 흐름 서버가 응답합니다.",
    });
    expect(manifest.sections.map((x) => x.id)).toEqual([
      "요청-흐름-2",
      "요청-흐름-4",
    ]);
    expect(manifest.artifacts[2]).toMatchObject({
      sectionId: "요청-흐름-2",
      chunkId: "요청-흐름-2",
      transcriptPath: "/tts-artifacts/study/backend/day1/section-001.txt",
    });
    expect(buildNativeTtsArticleManifest(input).cacheKey).toBe(
      manifest.cacheKey,
    );
    expect(
      buildNativeTtsArticleManifest(make(p(text("수정함")))).cacheKey,
    ).not.toBe(manifest.cacheKey);
  });
  it("does not parse literal text as headings or speak code, quiz answers or link destinations", () => {
    const input = make(
      heading("본문"),
      p(text("## [문법] <prefix>"), { type: "hardBreak" }, text("설명")),
      { type: "codeBlock", content: [text("## 비밀 코드")] },
      { type: "image", attrs: { src: "/x", alt: "그림" } },
      {
        type: "quiz",
        attrs: { items: [{ question: "왜일까요?", answer: "정답" }, null] },
      },
      p(text("끝")),
    );
    expect(buildNativeTtsArticleManifest(input).sections).toMatchObject([
      { title: "본문", text: "## [문법] <prefix> 설명 그림 왜일까요? 끝" },
    ]);
  });
  it("keeps notes, lists, captions, table rows and nested prose in document order", () => {
    const document = make(
      heading(" "),
      heading("개요"),
      {
        type: "callout",
        attrs: { title: "알림" },
        content: [p(text("첫 문단"))],
      },
      {
        type: "orderedList",
        content: [
          {
            type: "listItem",
            content: [
              p(text("항목")),
              { type: "blockquote", content: [p(text("인용"))] },
            ],
          },
        ],
      },
      { type: "image", attrs: { alt: "그래프", caption: "응답 시간" } },
      {
        type: "table",
        content: [{ type: "tableRow", content: [p(text("A")), p(text("B"))] }],
      },
      heading("세부", 4),
      p(text("끝")),
    );
    expect(buildNativeTtsArticleManifest(document).sections[0]?.text).toBe(
      "알림 첫 문단 항목 인용 응답 시간 A · B 세부 끝",
    );
    expect(articleSections(document)[1]?.bullets).toEqual(["항목", "A · B"]);
  });
  it("preserves the conclusion of long articles and keeps the two reading budgets distinct", () => {
    const parts = Array.from({ length: 28 }, (_, i) => [
      heading("단계 " + i),
      p(
        text(
          "시작 문장입니다. " +
            "과정 ".repeat(60) +
            "정리합니다. " +
            i +
            "단계의 결론입니다.",
        ),
      ),
    ]).flat();
    const { artifacts } = buildNativeTtsArticleManifest(make(...parts));
    const summary = artifacts[0]!.text;
    const core = artifacts[1]!.text;
    expect(summary).toContain("0단계의 결론입니다.");
    expect(summary).toContain("27단계의 결론입니다.");
    expect(core).toContain("27단계의 결론입니다.");
    expect(summary.split(" ").length).toBeLessThanOrEqual(220);
    expect(core.split(" ").length).toBeLessThanOrEqual(600);
    expect(summary.length).toBeLessThan(core.length);
    const single = buildNativeTtsArticleManifest(
      make(p(text("반복 ".repeat(620)))),
    );
    expect(single.artifacts[0]!.text).toMatch(/…$/);
    expect(single.artifacts[0]!.text.split(" ")).toHaveLength(220);
  });
  it("keeps the cause in a following paragraph when the introduction is long", () => {
    const input = make(
      heading("어떻게 생겼나요"),
      p(text("첫 문장입니다. " + "처음 이야기입니다. ".repeat(150))),
      p(
        text(
          "두 번째 단락에서 원인을 찾았습니다. " +
            "테스트를 기록합니다. ".repeat(120),
        ),
      ),
    );
    const short = buildNativeTtsArticleManifest(input).artifacts[0]!.text;
    expect(short).toContain("두 번째 단락에서 원인을 찾았습니다.");
    expect(short).toContain("첫 문장입니다.");
  });
  it("reports an empty source and limits transcript length", () => {
    expect(
      buildNativeTtsArticleManifest(make({ type: "codeBlock" })).artifacts[0],
    ).toMatchObject({ status: "failed", degradedReason: "empty-source-text" });
    expect(firstWords("하나 두 개", 2)).toBe("하나 두 …");
  });
});
