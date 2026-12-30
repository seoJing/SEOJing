import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { matchingRanges } from "@/widgets/search-highlight/SearchHighlight";
import { getReadPosts } from "@/widgets/recently-read/recently-read.utils";
import { ArticleToolbar } from "./ArticleToolbar";

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: vi.fn() }) }));
vi.mock("@/widgets/comment/GiscusComment", () => ({
  GiscusComment: ({ slug }: { slug: string }) => <p>{slug}</p>,
}));

function openReader() {
  render(
    <div className="journal-reader">
      <ArticleToolbar slug="test/one" title="본문" />
      <article data-article-surface>
        <div data-article-content>
          <h2 id="start">첫 부분</h2>
          <p>
            개<strong>발</strong>자와 개발자는 [1]을 읽어요.
          </p>
          <p>
            <button>개발자</button>
            <span aria-hidden="true">개발자</span>
          </p>
          <pre>
            dev<span>eloper</span> 개발자
          </pre>
        </div>
      </article>
    </div>,
  );
  return screen.getByRole("article");
}
function button(name: string) {
  return screen.getByRole("button", { name });
}

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  history.replaceState(null, "", "/");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.getSelection()?.removeAllRanges();
});

describe("본문 읽기", () => {
  it("restores the saved size and provides a keyboard and pointer exit", () => {
    localStorage.setItem("seojing-reader-size", "large");
    const article = openReader();
    expect(article).toHaveAttribute("data-size", "large");
    fireEvent.click(button("글자 크기"));
    fireEvent.click(button("작게"));
    expect(article).toHaveAttribute("data-size", "small");
    expect(localStorage.getItem("seojing-reader-size")).toBe("small");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(button("글자 크기")).toHaveFocus();
    fireEvent.click(button("글자 크기"));
    fireEvent.pointerDown(article);
    expect(button("글자 크기")).toHaveAttribute("aria-expanded", "false");
  });

  it("finds literal matches across inline styles, skips controls and leaves the source tree intact", async () => {
    const article = openReader();
    const before = article.innerHTML;
    expect(matchingRanges(article, "[1]").map((x) => x.toString())).toEqual([
      "[1]",
    ]);
    expect(matchingRanges(article, "PER 개").map((x) => x.toString())).toEqual([
      "per 개",
    ]);
    fireEvent.click(button("본문 검색"));
    const input = screen.getByRole("textbox", { name: "본문에서 찾기" });
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: "개발자" } });
    expect(await screen.findByText("1/3")).toBeVisible();
    fireEvent.keyDown(input, { key: "Enter", shiftKey: true });
    expect(screen.getByText("3/3")).toBeVisible();
    fireEvent.click(button("다음"));
    expect(screen.getByText("1/3")).toBeVisible();
    fireEvent.change(input, { target: { value: "다른 검색어" } });
    expect(await screen.findByText("결과 없음")).toBeVisible();
    expect(button("다음")).toBeDisabled();
    fireEvent.click(button("닫기"));
    expect(article.innerHTML).toBe(before);
  });

  it("stores the chapter and progress, and restores from a percentage when no hash is present", async () => {
    history.replaceState(null, "", "/?resume=25");
    const move = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    let top = -500;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        return this.tagName === "ARTICLE"
          ? new DOMRect(0, top, 600, window.innerHeight + 1000)
          : new DOMRect(0, 5, 10, 10);
      },
    );
    openReader();
    expect(move).toHaveBeenCalledWith(0, -250);
    await waitFor(() =>
      expect(getReadPosts()[0]).toMatchObject({
        href: "/blog/test/one",
        progress: 50,
        anchor: "start",
      }),
    );
    top = -1100;
    fireEvent.scroll(window);
    await waitFor(() =>
      expect(screen.getByRole("progressbar")).toHaveAttribute("value", "100"),
    );
  });

  it("offers the URL when the browser refuses clipboard access", async () => {
    const writeText = vi
      .fn()
      .mockRejectedValueOnce(new Error("denied"))
      .mockResolvedValueOnce(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    openReader();
    fireEvent.click(button("링크 복사"));
    expect(await screen.findByLabelText("복사할 주소")).toHaveValue(
      location.origin + "/blog/test/one",
    );
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(button("링크 복사"));
    expect(await screen.findByText("링크를 복사했어요.")).toBeVisible();
    expect(writeText).toHaveBeenCalledWith(location.origin + "/blog/test/one");
  });
});
