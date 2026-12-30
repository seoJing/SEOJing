import { expect, it } from "vitest";
import {
  documentErrors,
  validDraftSlug,
  coverPrompt,
  readDocumentFields,
  writeDocumentFields,
} from "./document-fields";

const previous = {
  tags: ["a", "b"],
  displayDate: "2026-01-01",
  cover: { src: "/image", kind: "uploaded", alt: "포스터", caption: "그림" },
  summaryVideo: {
    src: "/a.mp4",
    title: "소개",
    provider: "supertonic",
    caption: "요약",
    poster: "/poster",
    subtitles: "/subtitle.vtt",
  },
};
it("round-trips author metadata and distinguishes omissions from explicit removals", () => {
  const fields = readDocumentFields(previous);
  expect(
    writeDocumentFields({ ...fields, tags: " a, b ,a, " }, previous),
  ).toEqual({ ...previous, displayUpdatedAt: null });
  expect(writeDocumentFields(readDocumentFields(), previous)).toEqual({
    tags: [],
    cover: null,
    summaryVideo: null,
    displayDate: null,
    displayUpdatedAt: null,
  });
  expect(
    JSON.parse(JSON.stringify(writeDocumentFields(readDocumentFields()))),
  ).toEqual({ tags: [] });
  const replacement = writeDocumentFields(
    {
      ...fields,
      coverSrc: "/new",
      videoSrc: "/other",
      videoCaption: " ",
      poster: "",
      subtitles: "",
    },
    previous,
  );
  expect(replacement.cover).not.toHaveProperty("kind");
  expect(replacement.summaryVideo).toEqual({ src: "/other", title: "소개" });
});
it("only includes the requested editorial context in an offline image prompt", () => {
  const prompt = coverPrompt("제목", "설명" + "가".repeat(500), "React, CMS");
  expect(prompt).toContain("Article title: 제목");
  expect(prompt).toContain("Topics: React, CMS");
  expect(prompt).not.toContain("가".repeat(400));
  expect(coverPrompt("A", "", "")).not.toContain("Topics:");
});

it("preserves the original timestamps when only the text changes, even across the Seoul date boundary", () => {
  const source = {
    ...previous,
    tags: ["React, Query", "web"],
    displayUpdatedAt: "2026-12-01T19:02:04.000Z",
  };
  const fields = readDocumentFields(source);
  expect(fields.displayUpdatedAt).toBe("2026-12-02");
  expect(writeDocumentFields(fields, source)).toEqual(source);
  expect(
    writeDocumentFields({ ...fields, displayUpdatedAt: "2026-12-04" }, source),
  ).toMatchObject({ displayUpdatedAt: "2026-12-04" });
  expect(readDocumentFields({ displayDate: "invalid" }).displayDate).toBe("");
});

it("matches the CMS media and tag constraints before preview or save", () => {
  const fields = readDocumentFields(previous);
  expect(
    documentErrors({
      ...fields,
      videoSrc: "https://video.example.com/sample.mp4",
    }),
  ).toEqual({});
  const tags = Array.from({ length: 31 }, (_, i) => "Tag" + i).join(",");
  expect(
    Object.keys(
      documentErrors({
        ...fields,
        tags,
        poster: "//site.com/image",
        coverSrc: "data:abc",
        videoSrc: "invalid url",
        subtitles: "ftp://site.test/file",
      }),
    ).sort(),
  ).toEqual(["coverSrc", "poster", "subtitles", "tags", "videoSrc"]);
  expect(
    documentErrors({ ...fields, videoSrc: "", subtitles: "old metadata" }),
  ).toEqual({});
  expect(
    documentErrors({ ...fields, coverSrc: "https://[" }).coverSrc,
  ).toBeDefined();
  for (const slug of ["SEOJing/예시-글", "A_1/b", "  Study/day-1  "])
    expect(validDraftSlug(slug)).toBe(true);
  for (const slug of [
    "",
    "a//b",
    "x/../bad",
    "./a",
    "_/-",
    "title-",
    "x--y",
    "예시/글 제목",
    "/a/",
    "b//",
  ])
    expect(validDraftSlug(slug)).toBe(false);
});
