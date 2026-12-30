import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { articleExcerpts, selectedExcerpt } from "./excerpt";
import { QuoteCard } from "./QuoteCard";
import { paintQuote } from "./paint";

function choose(element: Element) {
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  const range = document.createRange();
  range.selectNodeContents(element);
  selection.addRange(range);
  return selection;
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.getSelection()?.removeAllRanges();
});

describe("public excerpts", () => {
  it("protects boundaries and copies literal text across inline marks with its heading", () => {
    render(
      <>
        <p>다른 내용</p>
        <article>
          <h2 id="hello">첫 장</h2>
          <p>
            작은 <em>한글</em> 문장입니다.
          </p>
          <pre>비공개 예시 코드</pre>
          <div data-article-quiz>정답</div>
          <h2 id="next">다음</h2>
        </article>
      </>,
    );
    const article = screen.getByRole("article");
    expect(selectedExcerpt(article, null)).toBeUndefined();
    const p = article.querySelector("p")!;
    expect(selectedExcerpt(article, choose(p))).toEqual({
      text: "작은 한글 문장입니다.",
      heading: "hello",
    });
    for (const el of [
      screen.getByText("정답"),
      screen.getByText("다른 내용"),
      article.querySelector("pre")!,
      article,
    ]) {
      expect(selectedExcerpt(article, choose(el))).toBeUndefined();
    }
    expect(articleExcerpts(article)).toEqual([
      { text: "작은 한글 문장입니다.", heading: "hello" },
    ]);
  });

  it("samples long articles evenly and never splits a surrogate pair", () => {
    render(
      <article>
        <h2 id="q">첫 장</h2>
        {Array.from({ length: 30 }, (_, i) => (
          <p key={i}>{i}번째 문단에 있는 공개한 문장입니다.</p>
        ))}
        <p>{"🍊".repeat(200)}</p>
        <pre>
          <p>복사하지 않는 코드를 넣었습니다.</p>
        </pre>
      </article>,
    );
    const root = screen.getByRole("article");
    const chosen = selectedExcerpt(
      root,
      choose(screen.getByText("🍊".repeat(200))),
    );
    expect(chosen?.text).toBe("🍊".repeat(179) + "…");
    const options = articleExcerpts(root, chosen);
    expect(options).toHaveLength(10);
    expect(options[0]).toBe(chosen);
    expect(options[1]?.text).toMatch(/^0번째/);
    expect(options.at(-1)?.text).toMatch(/^29번째/);
  });

  it("offers a chapter link after a selection and works with the keyboard entry point too", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(
      <>
        <article data-article-content>
          <h2 id="첫-장">첫 번째</h2>
          <p>문장을 골랐습니다.</p>
          <p>이것은 다른 내용이 담긴 문장입니다.</p>
        </article>
        <QuoteCard title="제목" author="서진규" slug="foo/bar" />
      </>,
    );
    choose(screen.getByText("문장을 골랐습니다."));
    fireEvent(document, new Event("selectionchange"));
    fireEvent.click(
      await screen.findByRole("button", {
        name: "선택한 문장으로 카드 만들기",
      }),
    );
    await screen.findByRole("dialog", { name: "문장 카드" });
    await waitFor(() => expect(screen.getByRole("alert")).toBeVisible());
    expect(screen.getByRole("button", { name: "PNG 저장" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "출처와 함께 복사" }));
    expect(writeText).toHaveBeenCalledWith(
      "“문장을 골랐습니다.”\n— 서진규, 제목\nhttps://seojing.com/blog/foo/bar#" +
        encodeURIComponent("첫-장"),
    );
    fireEvent.click(screen.getByRole("button", { name: "다음 문장" }));
    expect(screen.getByText("2 / 2")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "이전 문장" }));
    fireEvent.click(screen.getByRole("button", { name: "문장 카드 닫기" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "문장 카드 만들기" }));
    expect(screen.queryByRole("button", { name: "다음 문장" })).toBeNull();
    expect(screen.getByRole("dialog")).toHaveAccessibleName("문장 카드");
  });
  it("draws only the quote, article and attribution on an opaque square", () => {
    const ctx = {
      fillText: vi.fn(),
      fillRect: vi.fn(),
      measureText: (s: string) => ({ width: s.length * 27 }),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
    };
    const canvas = document.createElement("canvas");
    const text = {
      author: "서진규",
      quote: "본문",
      title: "글",
      url: "https://seojing.com/blog/slug",
      theme: "ink" as const,
    };
    vi.spyOn(canvas, "getContext")
      .mockReturnValueOnce(null)
      .mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    expect(() => paintQuote(canvas, text)).toThrow("캔버스");
    paintQuote(canvas, text);
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 1080, 1080);
    expect(ctx.fillText).toHaveBeenCalledWith(
      "Tech Blog",
      76 + ctx.measureText("SEO Jing").width + 32,
      83,
    );
    expect(ctx.fillText.mock.calls.map((row) => row[0])).toEqual([
      "SEO Jing",
      "Tech Blog",
      "본문",
      "글",
      "서진규",
      "seojing.com/blog/slug",
    ]);
  });
});
