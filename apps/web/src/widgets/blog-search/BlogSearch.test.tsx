import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BlogSearch } from "./BlogSearch";

const file = {
  type: "file",
  kind: "article",
  path: "/study/session",
  name: "session",
  frontmatter: {
    title: "로그인 시 세션",
    date: "2026-11-01",
    description: "서버와 클라이언트",
    tags: ["HTTP"],
  },
};
const fetchIndex = vi.fn();

beforeEach(() => {
  fetchIndex.mockReset();
  vi.stubGlobal("fetch", fetchIndex);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("글 찾기", () => {
  it("focuses the query field and filters by title, description and tags", async () => {
    const close = vi.fn();
    fetchIndex.mockResolvedValueOnce(Response.json({ articles: [file] }));
    render(<BlogSearch onClose={close} />);
    const input = screen.getByRole("searchbox");
    expect(input).toHaveFocus();
    expect(await screen.findByText("최근 글")).toBeVisible();
    fireEvent.change(input, { target: { value: "클라이언트 http" } });
    expect(screen.getByText("1편을 찾았어요.")).toBeVisible();
    expect(
      screen.getByRole("link", { name: /로그인 시 세션/ }),
    ).toHaveAttribute("href", "/blog/study/session");
    expect(
      screen.getByRole("button", { name: "검색 결과 전체 보기" }),
    ).toHaveAttribute("form", "all-results");
    fireEvent.change(input, { target: { value: "없는 검색어" } });
    expect(screen.getByText("일치하는 글이 없어요.")).toBeVisible();
    fireEvent.keyDown(input, { key: "Escape", isComposing: true });
    expect(close).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(close).toHaveBeenCalledOnce();
  });

  it.each([
    () => new Response(null, { status: 503 }),
    () => Response.json({ articles: null }),
  ])("recovers after an unavailable index", async (fail) => {
    fetchIndex
      .mockResolvedValueOnce(fail())
      .mockResolvedValueOnce(Response.json({ articles: [] }));
    const close = vi.fn();
    render(<BlogSearch onClose={close} />);
    fireEvent.click(await screen.findByRole("button", { name: "다시 시도" }));
    expect(await screen.findByText("최근 글")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "검색 닫기" }));
    expect(close).toHaveBeenCalledOnce();
  });

  it("does not keep requesting the index after leaving the dialog", async () => {
    fetchIndex.mockImplementationOnce(() => new Promise(() => {}));
    const { unmount } = render(<BlogSearch onClose={vi.fn()} />);
    await waitFor(() => expect(fetchIndex).toHaveBeenCalledOnce());
    const signal = fetchIndex.mock.calls[0]![1].signal as AbortSignal;
    expect(signal.aborted).toBe(false);
    unmount();
    expect(signal.aborted).toBe(true);
  });
});
