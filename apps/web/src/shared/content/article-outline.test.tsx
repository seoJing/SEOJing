import { BackendArticleBlocksContent } from "./article-body";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ArticleOutline } from "./ArticleOutline";
import { toBackendArticleContentData } from "./article-adapter";

function heading(level: number, text: string) {
  return {
    type: "heading",
    attrs: { level },
    content: [{ type: "text", text }],
  };
}

function article(...content: unknown[]) {
  return toBackendArticleContentData({
    slug: "outline",
    title: "글 제목",
    description: null,
    publishedAt: null,
    updatedAt: "2026-12-13",
    toc: [{ id: "stale-api-anchor", depth: 2, text: "사용하지 않는 목차" }],
    body: { html: "", document: { type: "doc", content } },
  });
}

describe("CMS article outline", () => {
  it("groups H1/H2 with the exact rendered anchor IDs, even for duplicate headings", () => {
    const data = article(
      heading(2, "앞부분"),
      heading(1, "흐름"),
      heading(2, "반복"),
      heading(2, "반복"),
      heading(3, "별도 목차 미표시"),
      heading(1, "마무리"),
    );
    expect(data.outline).toEqual([
      { id: "앞부분-0", text: "앞부분", children: [] },
      {
        id: "흐름-1",
        text: "흐름",
        children: [
          { id: "반복-2", text: "반복" },
          { id: "반복-3", text: "반복" },
        ],
      },
      { id: "마무리-5", text: "마무리", children: [] },
    ]);
    const html = renderToStaticMarkup(
      <BackendArticleBlocksContent article={data.article} />,
    );
    expect(html).not.toContain("<h1");
    expect(html).toContain('<h2 id="흐름-1">흐름</h2>');
    expect(html).toContain('<h3 id="반복-2">반복</h3>');
    for (const group of data.outline) {
      for (const item of [group, ...group.children]) {
        expect(html).toContain(`id="${item.id}"`);
      }
    }
  });

  it("uses H2/H3 when H1 is only the page title, and omits empty headings", () => {
    expect(
      article(heading(2, "실험"), heading(3, "결과"), heading(2, " ")).outline,
    ).toEqual([
      {
        id: "실험-0",
        text: "실험",
        children: [{ id: "결과-1", text: "결과" }],
      },
    ]);
  });

  it("ignores nested headings and returns no outline for an empty document", () => {
    expect(
      article({ type: "blockquote", content: [heading(2, "인용문 제목")] })
        .outline,
    ).toEqual([]);
    expect(article().outline).toEqual([]);
  });

  it("renders malformed levels with the existing H6 fallback outside the outline", () => {
    const data = article(heading(2, "실험"), heading(NaN, "잘못된 단계"), {
      type: "heading",
      content: [{ type: "text", text: "단계 없음" }],
    });
    expect(data.outline).toEqual([
      { id: "실험-0", text: "실험", children: [] },
    ]);
    const html = renderToStaticMarkup(
      <BackendArticleBlocksContent article={data.article} />,
    );
    expect(html).toContain('<h6 id="잘못된-단계-1">잘못된 단계</h6>');
    expect(html).toContain('<h6 id="단계-없음-2">단계 없음</h6>');
  });
});

describe("current outline link", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("highlights the last heading at the scroll limit even below the reading line", async () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(180);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(1_000);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(800);
    const top = vi
      .spyOn(Element.prototype, "scrollTop", "get")
      .mockReturnValue(100);
    render(
      <div className="journal-reader">
        <article data-article-surface>
          <h2 id="first" style={{ scrollMarginTop: "96px" }}>
            첫 절
          </h2>
          <h2 id="last">마지막 절</h2>
        </article>
        <ArticleOutline
          groups={[
            { id: "first", text: "첫 절", children: [] },
            { id: "last", text: "마지막 절", children: [] },
          ]}
        />
      </div>,
    );
    vi.spyOn(
      screen.getByRole("heading", { name: "마지막 절" }),
      "getBoundingClientRect",
    ).mockReturnValue(new DOMRect(0, 150));
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "첫 절" })).toHaveAttribute(
        "aria-current",
        "location",
      ),
    );

    top.mockReturnValue(200);
    fireEvent.scroll(window);
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "마지막 절" })).toHaveAttribute(
        "aria-current",
        "location",
      ),
    );

    top.mockReturnValue(100);
    fireEvent.scroll(window);
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "첫 절" })).toHaveAttribute(
        "aria-current",
        "location",
      ),
    );
  });
});
