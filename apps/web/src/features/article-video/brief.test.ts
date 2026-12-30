import { describe, expect, it } from "vitest";
import { wrapText } from "@/shared/lib/paper-canvas";
import {
  parseScript,
  briefPrompt,
  formatScript,
  createBrief,
  briefCaptions,
  duration,
  sceneAt,
} from "./brief";

const block = (text: string, type = "paragraph") => ({
  type,
  attrs: { level: 2 },
  content: [{ type: "text", text }],
});
const input = {
  slug: "a",
  title: "요약",
  description: "",
  document: { type: "doc", content: [block("첫 문단"), block("둘째 문단")] },
};

describe("article video", () => {
  it("requires a title and uses paragraph order when there are no headings", () => {
    expect(createBrief({ ...input, title: "  " })).toEqual([]);
    expect(createBrief(input)).toEqual([
      { title: "요약", body: "첫 문단" },
      { title: "본문에서", body: "둘째 문단" },
    ]);
    expect(createBrief({ ...input, description: "첫 문단" })).toHaveLength(2);
    expect(createBrief({ ...input, document: null })).toEqual([
      { title: "요약", body: "" },
    ]);
  });
  it("samples the beginning, middle and end, keeping only supplied text", () => {
    const content = [
      block("제외할 코드", "codeBlock"),
      ...Array.from({ length: 5 }, (_, i) => [
        block(i + "번", "heading"),
        block("긴 문장입니다. " + "문맥 ".repeat(60)),
      ]).flat(),
    ];
    const scenes = createBrief({
      ...input,
      title: "가".repeat(61),
      description: "직접 쓴 소개",
      document: { type: "doc", content },
    });
    expect(scenes.map((s) => s.title)).toEqual([
      "가".repeat(59) + "…",
      "0번",
      "2번",
      "4번",
    ]);
    expect(scenes[0]!.body).toBe("직접 쓴 소개");
    expect(scenes[3]!.body).toBe("긴 문장입니다.");
    expect(JSON.stringify(scenes)).not.toContain("제외할 코드");
    expect(
      createBrief({
        ...input,
        document: { type: "doc", content: content.slice(0, 3) },
      }),
    ).toHaveLength(2);
  });
  it("accepts plain text, guards the scene budget and omits code and quiz answers in editing requests", () => {
    const script = [
      { title: "사건", body: "요청이 성공했어요." },
      { title: "단서", body: "그래도 화면이 비어 있었어요." },
    ];
    expect(parseScript(formatScript(script).replaceAll("\n", "\r\n"))).toEqual(
      script,
    );
    expect(parseScript("  제목  \n 첫째\n 둘째\n \n끝")).toEqual([
      { title: "제목", body: "첫째 둘째" },
      { title: "끝", body: "" },
    ]);
    expect(() => parseScript(" ")).toThrow(/붙여넣어/);
    expect(() => parseScript("A\n\nB\n\nC\n\nD\n\nE")).toThrow(/4개/);
    expect(() => parseScript("제목\n" + "가".repeat(101))).toThrow(/100자/);
    const prompt = briefPrompt({
      ...input,
      document: {
        type: "doc",
        content: [
          block("실제 내용"),
          block("private()", "codeBlock"),
          {
            type: "quiz",
            attrs: { items: [{ question: "Q", answer: "비공개" }] },
          },
        ],
      },
    });
    expect(prompt).toContain("실제 내용");
    expect(prompt).not.toMatch(/비공개|private\(\)/);
  });
  it("caps duration, handles symbols and emits valid adjacent WebVTT cues", () => {
    const scenes = [
      { title: "태그 <a> &", body: "A\n\nB" },
      { title: "2장", body: "다".repeat(150) },
    ];
    expect(duration(scenes[0]!)).toBe(5);
    expect(duration(scenes[1]!)).toBe(12);
    const captions = briefCaptions(scenes);
    expect(captions).toContain(
      "WEBVTT\n\n1\n00:00:00.000 --> 00:00:05.000\n태그 &lt;a&gt; &amp;\nA B",
    );
    expect(captions).toContain("2\n00:00:05.000 --> 00:00:17.000\n");
  });
  it("selects the correct scene when seeking across caption boundaries or replaying", () => {
    const scenes = [
      { title: "첫 장", body: "시작" },
      { title: "둘째", body: "상세".repeat(49) },
      { title: "마지막", body: "끝" },
    ];
    expect(
      [0, 4.99, 5, 14.9, 15, 20, 2].map((time) => sceneAt(scenes, time)),
    ).toEqual([0, 0, 1, 1, 2, 2, 0]);
  });
  it("wraps Korean words and breaks long tokens only if they exceed the canvas width", () => {
    const measure = (s: string) => Array.from(s).length;
    expect(wrapText("한글 한글 abcdefghij", 5, measure)).toEqual([
      "한글 한글",
      "abcde",
      "fghij",
    ]);
    expect(wrapText("🍊🍊🍊", 2, measure)).toEqual(["🍊🍊", "🍊"]);
    expect(wrapText("", 3, measure)).toEqual([]);
  });
});
