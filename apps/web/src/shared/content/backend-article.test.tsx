import { BackendArticleBlocksContent } from "./article-body";
import { renderToStaticMarkup } from "react-dom/server";
import { env as cloudflareEnv } from "cloudflare:workers";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type MockArticleImageProps = { src: string; alt: string; caption?: string };
type MockChildrenProps = { children: ReactNode };
type MockArticleQuizItemProps = {
  question: ReactNode;
  choices?: string[];
  answer: string | number;
  explanation?: ReactNode;
};
type MockCodeBlockProps = { language?: string; children: ReactNode };

vi.mock("@app/ui/article", async () => {
  const React = await import("react");
  return {
    ArticleImage: ({ src, alt, caption }: MockArticleImageProps) =>
      React.createElement(
        "figure",
        { "data-article-image": true },
        React.createElement("img", { src, alt }),
        caption ? React.createElement("figcaption", null, caption) : null,
      ),
    ArticleQuiz: ({ children }: MockChildrenProps) =>
      React.createElement("section", { "data-article-quiz": true }, children),
    ArticleQuizItem: ({
      question,
      choices,
      answer,
      explanation,
    }: MockArticleQuizItemProps) =>
      React.createElement(
        "div",
        { "data-article-quiz-item": true, "data-answer": answer },
        question,
        choices?.map((choice: string) =>
          React.createElement("span", { key: choice }, choice),
        ),
        explanation,
      ),
    CodeBlock: ({ language, children }: MockCodeBlockProps) =>
      React.createElement(
        "pre",
        { "data-code-block": true, "data-language": language },
        React.createElement("code", null, children),
      ),
    ArticleTable: ({ children }: MockChildrenProps) =>
      React.createElement("table", null, children),
    Subtitle: ({ children, id }: MockChildrenProps & { id?: string }) =>
      React.createElement("h2", { id }, children),
  };
});

import {
  fetchBackendArticle,
  loadBackendArticleContent,
  loadBackendArticleContentResult,
  toBackendArticleContentData,
  type BackendArticleApiResponse,
} from "./backend-article";
import { BackendArticleDocument } from "./backend-article-document";

const article: BackendArticleApiResponse = {
  slug: "study/backend/day1",
  title: "백엔드 스터디 Day 1",
  description: "API에서 온 설명",
  publishedAt: "2026-06-28T00:00:00.000Z",
  updatedAt: "2026-06-28T01:00:00.000Z",
  body: {
    html: '<h2 id="intro">도입</h2><p>API 본문입니다.</p>',
    blocks: [
      {
        id: "intro",
        type: "HEADING",
        sortOrder: 0,
        content: { level: 2, text: "도입" },
        plainText: "도입",
      },
      {
        id: "intro-body",
        type: "PARAGRAPH",
        sortOrder: 1,
        content: { text: "API 본문입니다." },
        plainText: "API 본문입니다.",
      },
    ],
  },
};

describe("backend article content adapter", () => {
  it("fails closed on malformed document roots and unsafe presentation attributes", () => {
    for (const document of [null, {}, { type: "doc", content: null }]) {
      expect(
        renderToStaticMarkup(<BackendArticleDocument document={document} />),
      ).toBe("");
    }
    const markup = renderToStaticMarkup(
      <BackendArticleDocument
        document={{
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "unsafe link",
                  marks: [
                    { type: "link", attrs: { href: "javascript:alert(1)" } },
                  ],
                },
                {
                  type: "text",
                  text: "invalid style",
                  marks: [
                    {
                      type: "textStyle",
                      attrs: {
                        color: "red;position:fixed",
                        fontSize: "999px",
                        fontFamily: "unknown",
                      },
                    },
                  ],
                },
              ],
            },
            {
              type: "image",
              attrs: { src: "/safe.png", alt: "safe", size: "oversize" },
            },
            {
              type: "table",
              content: [
                {
                  type: "tableRow",
                  content: [
                    {
                      type: "tableCell",
                      attrs: { colspan: "2", align: "url(evil)" },
                      content: [
                        {
                          type: "paragraph",
                          content: [{ type: "text", text: "cell" }],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            { type: "unknown" },
          ],
        }}
      />,
    );
    expect(markup).toContain("unsafe link");
    expect(markup).toContain("/safe.png");
    expect(markup).not.toContain("javascript:");
    expect(markup).not.toContain("position:fixed");
    expect(markup).not.toContain("url(evil)");
    expect(markup).not.toContain('colSpan="2"');
  });
  it("renders JSON documents with marks, aligned tables, and every quiz item", () => {
    const content = toBackendArticleContentData({
      ...article,
      tags: ["CMS"],
      cover: { src: "/cover.png", alt: "cover" },
      displayDate: "2026-03-23T00:00:00.000Z",
      body: {
        html: "<p>HTML fallback</p>",
        document: {
          type: "doc",
          content: [
            {
              type: "heading",
              attrs: { level: 2 },
              content: [{ type: "text", text: "제목" }],
            },
            {
              type: "paragraph",
              content: [
                { type: "text", text: "중요", marks: [{ type: "bold" }] },
              ],
            },
            {
              type: "table",
              content: [
                {
                  type: "tableRow",
                  content: [
                    {
                      type: "tableHeader",
                      attrs: { align: "right" },
                      content: [
                        {
                          type: "paragraph",
                          content: [{ type: "text", text: "값" }],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              type: "quiz",
              attrs: {
                items: [
                  {
                    mode: "multiple",
                    question: "첫째?",
                    choices: ["아니오", "예"],
                    answer: 1,
                  },
                  { mode: "description", question: "둘째?", answer: "정답" },
                ],
              },
            },
          ],
        },
      },
    });
    const markup = renderToStaticMarkup(
      <BackendArticleBlocksContent article={content.article} />,
    );
    expect(markup).toContain("<strong>중요</strong>");
    expect(markup).toContain("text-align:right");
    expect(markup).toContain("첫째?");
    expect(markup).toContain("둘째?");
    expect(markup).not.toContain("HTML fallback");
    expect(content.frontmatter.tags).toEqual(["CMS"]);
    expect(content.frontmatter.cover?.src).toBe("/cover.png");
  });

  it("preserves the converted document's lists, media, code, callouts, and safe inline marks", () => {
    const content = toBackendArticleContentData({
      ...article,
      body: {
        html: "<p>Obsolete MDX fallback</p>",
        document: {
          type: "doc",
          content: [
            {
              type: "heading",
              attrs: { level: 1 },
              content: [{ type: "text", text: "Main title" }],
            },
            {
              type: "heading",
              attrs: { level: 3 },
              content: [{ type: "text", text: "Sub title" }],
            },
            {
              type: "heading",
              attrs: { level: 4 },
              content: [{ type: "text", text: "Deep title" }],
            },
            {
              type: "heading",
              attrs: { level: 5 },
              content: [{ type: "text", text: "Fifth title" }],
            },
            {
              type: "heading",
              attrs: { level: 6 },
              content: [{ type: "text", text: "Sixth title" }],
            },
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "emphasis",
                  marks: [{ type: "italic" }, { type: "strike" }],
                },
                { type: "hardBreak" },
                { type: "text", text: "code", marks: [{ type: "code" }] },
                {
                  type: "text",
                  text: "mail",
                  marks: [
                    {
                      type: "link",
                      attrs: { href: "mailto:hello@example.com" },
                    },
                  ],
                },
                {
                  type: "text",
                  text: "unsafe",
                  marks: [
                    { type: "link", attrs: { href: "javascript:alert(1)" } },
                  ],
                },
                {
                  type: "text",
                  text: "colored",
                  marks: [
                    {
                      type: "textStyle",
                      attrs: {
                        color: "#123456",
                        fontSize: "18px",
                        fontFamily: "serif",
                      },
                    },
                  ],
                },
              ],
            },
            {
              type: "bulletList",
              content: [
                {
                  type: "listItem",
                  content: [
                    {
                      type: "paragraph",
                      content: [{ type: "text", text: "bullet" }],
                    },
                  ],
                },
              ],
            },
            {
              type: "orderedList",
              attrs: { start: 3 },
              content: [
                {
                  type: "listItem",
                  content: [
                    {
                      type: "paragraph",
                      content: [{ type: "text", text: "third" }],
                    },
                  ],
                },
              ],
            },
            {
              type: "blockquote",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "quoted" }],
                },
              ],
            },
            { type: "horizontalRule" },
            {
              type: "codeBlock",
              attrs: { language: "ts" },
              content: [{ type: "text", text: "const answer = 42;" }],
            },
            {
              type: "image",
              attrs: {
                src: "/image.png",
                alt: "diagram",
                caption: "Diagram",
                size: "lg",
              },
            },
            {
              type: "callout",
              attrs: { tone: "warning", title: "Caution" },
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Careful" }],
                },
              ],
            },
            {
              type: "table",
              content: [
                {
                  type: "tableRow",
                  content: [
                    {
                      type: "tableHeader",
                      attrs: { colspan: 2, align: "center" },
                      content: [
                        {
                          type: "paragraph",
                          content: [{ type: "text", text: "Header" }],
                        },
                      ],
                    },
                    {
                      type: "tableCell",
                      attrs: { rowspan: 2, align: "left" },
                      content: [
                        {
                          type: "paragraph",
                          content: [{ type: "text", text: "Cell" }],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              type: "quiz",
              attrs: {
                title: "Knowledge check",
                items: [
                  {
                    mode: "essay",
                    question: "Why?",
                    answer: "Because",
                    explanation: "Reason",
                  },
                ],
              },
            },
          ],
        },
      },
    });
    const markup = renderToStaticMarkup(
      <BackendArticleBlocksContent article={content.article} />,
    );
    expect(markup).toContain("data-backend-article-document");
    expect(markup).toContain('<h2 id="main-title-0">Main title</h2>');
    expect(markup).toContain('<ol start="3">');
    expect(markup).toContain("mailto:hello@example.com");
    expect(markup).not.toContain('href="javascript:');
    expect(markup).toContain("color:#123456");
    expect(markup).toContain("data-code-block");
    expect(markup).toContain("/image.png");
    expect(markup).toContain('data-callout-tone="warning"');
    expect(markup).toContain('colSpan="2"');
    expect(markup).toContain("Knowledge check");
    expect(markup).not.toContain("Obsolete MDX fallback");
  });
  it("keeps sanitized CMS inline formatting in headings, lists, tables, and quotes", () => {
    const content = toBackendArticleContentData({
      ...article,
      body: {
        html: "",
        blocks: [
          {
            id: "h",
            type: "HEADING",
            sortOrder: 0,
            content: {
              level: 2,
              text: "Title",
              html: "<strong>Title</strong>",
            },
            plainText: "Title",
          },
          {
            id: "l",
            type: "PARAGRAPH",
            sortOrder: 1,
            content: {
              listType: "unordered",
              items: ["one"],
              itemsHtml: ["<em>one</em>"],
            },
            plainText: "one",
          },
          {
            id: "t",
            type: "PARAGRAPH",
            sortOrder: 2,
            content: {
              table: {
                headers: ["Key"],
                headersHtml: ["<strong>Key</strong>"],
                rows: [["value"]],
                rowsHtml: [["<code>value</code>"]],
              },
            },
            plainText: "Key | value",
          },
          {
            id: "q",
            type: "QUOTE",
            sortOrder: 3,
            content: { text: "quoted", html: "<em>quoted</em>" },
            plainText: "quoted",
          },
        ],
      },
    });
    const markup = renderToStaticMarkup(
      <BackendArticleBlocksContent article={content.article} />,
    );
    expect(markup).toContain("<strong>Title</strong>");
    expect(markup).toContain("<em>one</em>");
    expect(markup).toContain("<code>value</code>");
    expect(markup).toContain("<em>quoted</em>");
  });

  it("maps public article API payload to SEOJing content data", () => {
    const content = toBackendArticleContentData(article);

    expect(content.frontmatter).toMatchObject({
      title: "백엔드 스터디 Day 1",
      description: "API에서 온 설명",
      date: "2026-06-28T00:00:00.000Z",
      tags: [],
    });
    expect(content.source).toContain("API 본문입니다.");
    const markup = renderToStaticMarkup(
      <BackendArticleBlocksContent article={content.article} />,
    );
    expect(markup).toContain("data-backend-article-blocks");
    expect(markup).toContain("API 본문입니다.");
    expect(markup).toContain("article-prose");
    expect(markup).not.toContain("data-backend-article-html");
  });

  it("reuses existing CodeBlock, ArticleQuiz, and ArticleImage renderers for structured blocks", () => {
    const content = toBackendArticleContentData({
      ...article,
      body: {
        html: "<p>fallback should not duplicate structured blocks</p>",
        blocks: [
          {
            id: "code",
            type: "CODE",
            sortOrder: 0,
            content: { language: "ts", code: "const answer: number = 42;" },
            plainText: "const answer: number = 42;",
          },
          {
            id: "quiz",
            type: "QUIZ",
            sortOrder: 1,
            content: {
              renderHint: "ArticleQuiz",
              items: [
                {
                  props: {
                    mode: "multiple",
                    question: "정답은?",
                    choices: '["41", "42"]',
                    answer: "1",
                    explanation: "42입니다.",
                  },
                  rawMdx: "<ArticleQuizItem />",
                },
              ],
            },
            plainText: null,
          },
          {
            id: "image",
            type: "IMAGE",
            sortOrder: 2,
            content: {
              url: "/images/example.png",
              alt: "예시 이미지",
              caption: "예시 캡션",
            },
            plainText: "예시 이미지",
          },
        ],
      },
    });
    const markup = renderToStaticMarkup(
      <BackendArticleBlocksContent article={content.article} />,
    );

    expect(markup).toContain("data-code-block");
    expect(markup).toContain('data-language="ts"');
    expect(markup).toContain("const answer: number = 42;");
    expect(markup).toContain("data-article-quiz");
    expect(markup).toContain("정답은?");
    expect(markup).toContain("/images/example.png");
    expect(markup).toContain("예시 캡션");
    expect(markup).not.toContain("fallback should not duplicate");
  });

  it("renders basic markdown inline text and structured tables from backend blocks", () => {
    const content = toBackendArticleContentData({
      ...article,
      body: {
        html: "<p>fallback should not duplicate structured blocks</p>",
        blocks: [
          {
            id: "quote",
            type: "QUOTE",
            sortOrder: 0,
            content: { text: "예상 읽기 시간: 12분<br />" },
            plainText: "예상 읽기 시간: 12분<br />",
          },
          {
            id: "paragraph",
            type: "PARAGRAPH",
            sortOrder: 1,
            content: {
              text: "출력은 `local`이고 **생성 위치**를 기억합니다.",
            },
            plainText: null,
          },
          {
            id: "list",
            type: "PARAGRAPH",
            sortOrder: 2,
            content: {
              listType: "unordered",
              items: [
                "[Day 1: 숫자 모델과 NaN](/blog/study/javascript-quizbook/day1)",
                "[Effective TS Day 1](https://seojing.com/blog/study/effective-typescript/day1)",
              ],
            },
            plainText: null,
          },
          {
            id: "table",
            type: "PARAGRAPH",
            sortOrder: 3,
            content: {
              table: {
                headers: ["선언", "선언 전 읽기"],
                rows: [
                  ["`var`", "`undefined`"],
                  ["`let`", "TDZ 에러"],
                ],
              },
            },
            plainText: null,
          },
        ],
      },
    });
    const markup = renderToStaticMarkup(
      <BackendArticleBlocksContent article={content.article} />,
    );

    expect(markup).toContain("예상 읽기 시간: 12분<br/>");
    expect(markup).toContain("출력은 <code>local</code>이고 ");
    expect(markup).toContain("<strong>생성 위치</strong>");
    expect(markup).toContain("<ul>");
    expect(markup).toContain(
      '<a href="/blog/study/javascript-quizbook/day1">Day 1: 숫자 모델과 NaN</a>',
    );
    expect(markup).toContain(
      '<a href="https://seojing.com/blog/study/effective-typescript/day1">Effective TS Day 1</a>',
    );
    expect(markup).toContain("<table>");
    expect(markup).toContain("<th>선언</th>");
    expect(markup).toContain("<td><code>var</code></td>");
    expect(markup).not.toContain("fallback should not duplicate");
    expect(markup).not.toContain("&lt;br /&gt;");
    expect(markup).not.toContain("**생성 위치**");
  });

  it("renders backend RAW_MDX wrappers used by legacy study posts", () => {
    const content = toBackendArticleContentData({
      ...article,
      body: {
        html: "<p>fallback should not duplicate structured blocks</p>",
        blocks: [
          {
            id: "subtitle",
            type: "RAW_MDX",
            sortOrder: 0,
            content: {
              componentName: "Subtitle",
              props: { level: "2" },
              rawMdx: "<Subtitle level={2}>10주차 학습 자료</Subtitle>",
            },
            plainText: "Subtitle component omitted",
          },
          {
            id: "html-strong-list",
            type: "PARAGRAPH",
            sortOrder: 1,
            content: {
              items: [
                "<strong>학습 챕터:</strong> 한 입 크기로 잘라먹는 리액트",
              ],
            },
            plainText: null,
          },
          {
            id: "anchor",
            type: "RAW_MDX",
            sortOrder: 2,
            content: {
              componentName: "Anchor",
              props: {
                external:
                  "https://reactjs.winterlood.com/8c7c4423-01d2-4abc-9616-e95298522778",
              },
              rawMdx:
                '<Anchor external="https://reactjs.winterlood.com/8c7c4423-01d2-4abc-9616-e95298522778">\n  1. 컴포넌트\n</Anchor>',
            },
            plainText: "Anchor component omitted",
          },
          {
            id: "paragraph",
            type: "RAW_MDX",
            sortOrder: 3,
            content: {
              componentName: "Paragraph",
              rawMdx:
                '<Paragraph>드디어 <strong>React</strong>를 시작합니다.{" "}컴포넌트를 다룹니다.</Paragraph>',
            },
            plainText: "Paragraph component omitted",
          },
          {
            id: "anchor-href",
            type: "RAW_MDX",
            sortOrder: 4,
            content: {
              componentName: "Anchor",
              props: { href: "/blog/study/clab-26-1/week11" },
              rawMdx:
                '<Anchor href="/blog/study/clab-26-1/week11">다음 주차</Anchor>',
            },
            plainText: "Anchor component omitted",
          },
          {
            id: "unsafe-link",
            type: "PARAGRAPH",
            sortOrder: 5,
            content: { text: "[나쁜 링크](javascript:alert(1))" },
            plainText: null,
          },
          {
            id: "empty-subtitle",
            type: "RAW_MDX",
            sortOrder: 6,
            content: { componentName: "Subtitle" },
            plainText: "Subtitle component omitted",
          },
          {
            id: "separator",
            type: "PARAGRAPH",
            sortOrder: 7,
            content: { text: "---" },
            plainText: "---",
          },
        ],
      },
    });

    const markup = renderToStaticMarkup(
      <BackendArticleBlocksContent article={content.article} />,
    );

    expect(markup).toContain("<h2>10주차 학습 자료</h2>");
    expect(markup).toContain("<strong>학습 챕터:</strong>");
    expect(markup).toContain(
      '<a href="https://reactjs.winterlood.com/8c7c4423-01d2-4abc-9616-e95298522778">1. 컴포넌트</a>',
    );
    expect(markup).toContain(
      '<a href="/blog/study/clab-26-1/week11">다음 주차</a>',
    );
    expect(markup).toContain('<a href="#">나쁜 링크</a>');
    expect(markup).toContain(
      "드디어 <strong>React</strong>를 시작합니다. 컴포넌트를 다룹니다.",
    );
    expect(markup).toContain("<hr/>");
    expect(markup).not.toContain("Subtitle fallback");
    expect(markup).not.toContain("Anchor component omitted");
    expect(markup).not.toContain("Paragraph component omitted");
    expect(markup).not.toContain("&lt;strong&gt;");
  });

  it("keeps sanitized HTML fallback when no structured blocks are provided", () => {
    const content = toBackendArticleContentData({
      ...article,
      body: {
        html: '<h2 id="legacy">Legacy</h2><pre><code>legacy()</code></pre>',
        blocks: [],
      },
    });
    const markup = renderToStaticMarkup(
      <BackendArticleBlocksContent article={content.article} />,
    );

    expect(markup).toContain("data-backend-article-html");
    expect(markup).toContain("backend-article-html");
    expect(markup).toContain("legacy()");
  });

  it("covers defensive structured-block fallbacks for sparse backend content", () => {
    const content = toBackendArticleContentData({
      ...article,
      body: {
        html: "<p>fallback should not duplicate structured blocks</p>",
        blocks: [
          {
            id: "bad-heading",
            type: "HEADING",
            sortOrder: 0,
            content: { level: "not-a-number", text: "기본 heading" },
            plainText: "기본 heading",
          },
          {
            id: "deep-heading",
            type: "HEADING",
            sortOrder: 1,
            content: { level: 9, text: "깊은 heading" },
            plainText: "깊은 heading",
          },
          {
            id: "html-paragraph",
            type: "PARAGRAPH",
            sortOrder: 2,
            content: { html: "inline <strong>HTML</strong>" },
            plainText: null,
          },
          {
            id: "empty-table",
            type: "PARAGRAPH",
            sortOrder: 3,
            content: { table: { headers: ["A"], rows: [[], "bad"] } },
            plainText: "table fallback",
          },
          {
            id: "plain-code",
            type: "CODE",
            sortOrder: 4,
            content: {},
            plainText: "plain();",
          },
          {
            id: "image-alt-text",
            type: "IMAGE",
            sortOrder: 5,
            content: { src: "/images/fallback.png", altText: "대체 설명" },
            plainText: null,
          },
          {
            id: "single-quiz",
            type: "QUIZ",
            sortOrder: 6,
            content: {
              question: "서술형 질문",
              choices: "['A', 'B']",
              answer: true,
            },
            plainText: null,
          },
          {
            id: "unsupported-quiz",
            type: "QUIZ",
            sortOrder: 7,
            content: { items: [{ props: { question: "답 없음" } }] },
            plainText: null,
          },
          {
            id: "callout",
            type: "CALLOUT",
            sortOrder: 8,
            content: {
              props: { title: "주의", tone: "warning" },
              bodyText: "콜아웃 본문",
            },
            plainText: null,
          },
          {
            id: "unknown",
            type: "CUSTOM",
            sortOrder: 9,
            content: { componentName: "CustomBox", rawMdx: "<CustomBox />" },
            plainText: null,
          },
        ],
      },
    });
    const markup = renderToStaticMarkup(
      <BackendArticleBlocksContent article={content.article} />,
    );

    expect(markup).toContain("<h2>기본 heading</h2>");
    expect(markup).toContain("<h6>깊은 heading</h6>");
    expect(markup).toContain("inline <strong>HTML</strong>");
    expect(markup).toContain("table fallback");
    expect(markup).toContain('data-language="text"');
    expect(markup).toContain("plain();");
    expect(markup).toContain("/images/fallback.png");
    expect(markup).toContain("대체 설명");
    expect(markup).toContain("서술형 질문");
    expect(markup).toContain('data-answer="true"');
    expect(markup).toContain("QUIZ fallback");
    expect(markup).toContain('data-callout-tone="warning"');
    expect(markup).toContain("콜아웃 본문");
    expect(markup).toContain("CustomBox fallback");
    expect(markup).toContain("&lt;CustomBox /&gt;");
    expect(markup).not.toContain("fallback should not duplicate");
  });

  it("encodes slash-containing slugs for the backend article endpoint", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json(article, {
        status: 200,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchBackendArticle(
      "http://127.0.0.1:4000",
      "study/backend/day1",
    );

    expect(result?.slug).toBe("study/backend/day1");
    expect(fetchMock).toHaveBeenCalledWith(
      new URL("http://127.0.0.1:4000/articles/study%2Fbackend%2Fday1"),
      expect.objectContaining({
        headers: { Accept: "application/json" },
      }),
    );

    vi.unstubAllGlobals();
  });

  it("falls back to updatedAt, block text, and decoded html when metadata is sparse", () => {
    const content = toBackendArticleContentData({
      ...article,
      description: null,
      publishedAt: null,
      body: {
        html: "<style>.x{}</style><script>bad()</script><p>A&amp;B &lt; C &quot;D&quot; &#39;E&#39;&nbsp;</p>",
        blocks: [
          {
            id: "blank",
            type: "PARAGRAPH",
            sortOrder: 0,
            content: {},
            plainText: "   ",
          },
          {
            id: "summary",
            type: "PARAGRAPH",
            sortOrder: 1,
            content: {},
            plainText: "블록 설명",
          },
        ],
      },
    });

    expect(content.frontmatter.date).toBe("2026-06-28T01:00:00.000Z");
    expect(content.frontmatter.description).toBe("블록 설명");
    expect(content.source).toBe("A&B < C \"D\" 'E'");
  });

  it("uses the title when html and block text are empty", () => {
    const content = toBackendArticleContentData({
      ...article,
      description: null,
      body: { html: "", blocks: [] },
    });

    expect(content.frontmatter.description).toBe("백엔드 스터디 Day 1");
    expect(content.source).toBe("백엔드 스터디 Day 1");
  });

  it("returns null for missing API origin, 404, and failed backend fetches", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    vi.stubEnv("SEOJING_BACKEND_ARTICLE_API_ORIGIN", "");
    vi.stubEnv("SEOJING_BACKEND_API_ORIGIN", "");

    await expect(loadBackendArticleContent("study/backend/day1")).resolves.toBe(
      null,
    );

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response("nope", { status: 500 }))
      .mockRejectedValueOnce(new Error("network down"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchBackendArticle("http://127.0.0.1:4000/", "missing"),
    ).resolves.toBe(null);
    await expect(
      fetchBackendArticle("http://127.0.0.1:4000", "broken"),
    ).resolves.toBe(null);
    await expect(
      fetchBackendArticle("http://127.0.0.1:4000", "network"),
    ).resolves.toBe(null);
    expect(consoleError).toHaveBeenCalledTimes(2);

    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    consoleError.mockRestore();
  });

  it("loads and adapts backend article content when origin env is configured", async () => {
    vi.stubEnv("SEOJING_BACKEND_ARTICLE_API_ORIGIN", "http://127.0.0.1:4000");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(article)),
    );

    const content = await loadBackendArticleContent("study/backend/day1");

    expect(content?.frontmatter.title).toBe("백엔드 스터디 Day 1");

    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("uses the Cloudflare Worker env binding when process env is absent", async () => {
    const runtimeEnv = cloudflareEnv as unknown as Record<
      string,
      string | undefined
    >;
    runtimeEnv.SEOJING_BACKEND_ARTICLE_API_ORIGIN = "http://127.0.0.1:4000";
    const fetchMock = vi.fn(async () => Response.json(article));
    vi.stubGlobal("fetch", fetchMock);

    const content = await loadBackendArticleContent("study/backend/day1");

    expect(content?.frontmatter.title).toBe("백엔드 스터디 Day 1");
    expect(fetchMock).toHaveBeenCalledWith(
      new URL("http://127.0.0.1:4000/articles/study%2Fbackend%2Fday1"),
      expect.objectContaining({
        headers: { Accept: "application/json" },
      }),
    );

    delete runtimeEnv.SEOJING_BACKEND_ARTICLE_API_ORIGIN;
    vi.unstubAllGlobals();
  });
});

describe("backend article load outcomes", () => {
  const origin = "http://127.0.0.1:4000";

  beforeEach(() => {
    vi.stubEnv("SEOJING_BACKEND_ARTICLE_API_ORIGIN", origin);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("distinguishes an authoritative 404 without trying to parse its body", async () => {
    const response = new Response("Not found", { status: 404 });
    const json = vi.spyOn(response, "json");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => response),
    );

    await expect(
      loadBackendArticleContentResult(article.slug),
    ).resolves.toEqual({
      status: "not-found",
    });
    await expect(loadBackendArticleContent(article.slug)).resolves.toBeNull();
    await expect(fetchBackendArticle(origin, article.slug)).resolves.toBeNull();
    expect(json).not.toHaveBeenCalled();
  });

  it("returns adapted data on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(article)),
    );
    const result = await loadBackendArticleContentResult(article.slug);
    expect(result.status).toBe("found");
    if (result.status === "found") {
      expect(result.data.frontmatter.title).toBe(article.title);
    }
  });

  it.each([500, 503, 530])(
    "classifies HTTP %s as unavailable",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => new Response("upstream down", { status })),
      );
      await expect(
        loadBackendArticleContentResult(article.slug),
      ).resolves.toEqual({
        status: "unavailable",
      });
      await expect(loadBackendArticleContent(article.slug)).resolves.toBeNull();
    },
  );

  it.each([401, 403, 429])(
    "keeps HTTP %s distinct from an outage",
    async (httpStatus) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => new Response(null, { status: httpStatus })),
      );
      await expect(
        loadBackendArticleContentResult(article.slug),
      ).resolves.toEqual({
        status: "rejected",
        httpStatus,
      });
      await expect(loadBackendArticleContent(article.slug)).resolves.toBeNull();
    },
  );

  it("classifies transport rejection as unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("fetch failed")),
    );
    await expect(
      loadBackendArticleContentResult(article.slug),
    ).resolves.toEqual({
      status: "unavailable",
    });
  });

  it("classifies a missing origin as unavailable without fetching", async () => {
    vi.stubEnv("SEOJING_BACKEND_ARTICLE_API_ORIGIN", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      loadBackendArticleContentResult(article.slug),
    ).resolves.toEqual({
      status: "unavailable",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("catches malformed JSON after a successful HTTP response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("invalid JSON")),
    );
    await expect(
      loadBackendArticleContentResult(article.slug),
    ).resolves.toEqual({
      status: "unavailable",
    });
    await expect(loadBackendArticleContent(article.slug)).resolves.toBeNull();
    await expect(fetchBackendArticle(origin, article.slug)).resolves.toBeNull();
  });

  it.each(["result", "content", "fetch"] as const)(
    "catches a streamed JSON body abort after headers in the %s adapter",
    async (adapter) => {
      const abort = new AbortController();
      const response = new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('{"slug":'));
            abort.signal.addEventListener(
              "abort",
              () => controller.error(abort.signal.reason),
              { once: true },
            );
          },
        }),
      );
      const fetchMock = vi.fn(async () => response);
      vi.stubGlobal("fetch", fetchMock);
      const pending =
        adapter === "result"
          ? loadBackendArticleContentResult(article.slug, abort.signal)
          : adapter === "content"
            ? loadBackendArticleContent(article.slug, abort.signal)
            : fetchBackendArticle(origin, article.slug, abort.signal);

      // Ensure fetch already resolved and json() is consuming the partial body.
      await vi.waitFor(() => expect(response.bodyUsed).toBe(true));
      expect(fetchMock).toHaveBeenCalledWith(
        expect.any(URL),
        expect.objectContaining({ signal: abort.signal }),
      );
      abort.abort(new DOMException("body read timed out", "TimeoutError"));
      await expect(pending).resolves.toEqual(
        adapter === "result" ? { status: "unavailable" } : null,
      );
    },
  );
});
