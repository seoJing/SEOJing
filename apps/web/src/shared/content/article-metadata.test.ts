import { expect, it } from "vitest";
import { articleMetadata } from "./article-metadata";
import { toBackendArticleContentData } from "./article-adapter";
import { articleJsonLd } from "@/shared/seo/json-ld";
import { buildArticleMetadata } from "@/shared/seo/metadata";

const item = {
  slug: "kd-team/otp/galaxy-whale-pdfjs-tohex",
  title: "표지",
  description: "공개 설명",
  publishedAt: "2026-11-23",
  updatedAt: "2026-11-25",
  displayDate: "",
  displayUpdatedAt: "  ",
  category: "KD Team",
};

it("uses a published illustration consistently and prioritizes the CMS", () => {
  const fallback = articleMetadata(item);
  expect(fallback.cover?.src).toBe("/images/editorial/whale.webp");
  expect(fallback.updated).toBeUndefined();
  expect(fallback.date).toBe(item.publishedAt);
  const cover = { src: "/edited.webp", alt: "CMS 커버" };
  const fromEditor = articleMetadata({ ...item, cover });
  expect(fromEditor.cover).toEqual(cover);
  expect(articleMetadata({ ...item, slug: "study/new" })).not.toHaveProperty(
    "cover",
  );
  const slug = item.slug.split("/");
  expect(articleJsonLd(slug, fromEditor, "").image).toEqual([
    "https://seojing.com/edited.webp",
  ]);
  expect(buildArticleMetadata(slug, fallback, "").openGraph).toMatchObject({
    images: [{ height: 800, width: 1200, url: fallback.cover?.src }],
  });
});

it("uses the same canonical document for preview and public reading metrics", () => {
  const content = toBackendArticleContentData({
    ...item,
    body: {
      html: "<p>stale</p>",
      document: { type: "doc", content: [{ type: "text", text: "최신 본문" }] },
    },
  });
  expect(content.source).toBe("최신 본문");
  expect(content.frontmatter).toEqual(articleMetadata(item));
});

it("uses inline marks as formatting instead of word separators and ignores stale block summaries", () => {
  const article = toBackendArticleContentData({
    ...item,
    description: null,
    body: {
      html: "old text",
      blocks: [
        {
          type: "PARAGRAPH",
          id: "old",
          plainText: "old block",
          sortOrder: 1,
          content: {},
        },
      ],
      document: {
        type: "doc",
        content: [
          {
            type: "heading",
            attrs: { level: 2 },
            content: [{ type: "text", text: "문단" }],
          },
          {
            type: "paragraph",
            content: [
              { type: "text", text: "개" },
              { type: "text", text: "발", marks: [{ type: "bold" }] },
              { type: "text", text: "자" },
            ],
          },
          {
            type: "quiz",
            attrs: {
              items: [{ question: "무슨 일인가요?", answer: "가려야 하는 답" }],
            },
          },
          { type: "image", attrs: { alt: "구조도" } },
        ],
      },
    },
  });
  expect(article.source).toBe("문단 개발자 무슨 일인가요? 구조도");
  expect(article.frontmatter.description).toBe(article.source);
});
