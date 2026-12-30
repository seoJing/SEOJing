import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@app/ui";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getRecentContentTree } from "@/shared/config";
import { Cases } from "./Cases";

vi.mock("@/shared/config", () => ({ getRecentContentTree: vi.fn() }));
vi.mock("@app/design-system/motion", () => ({
  Reveal: ({ children, ...props }: React.ComponentProps<"section">) => (
    <section {...props}>{children}</section>
  ),
  SplitReveal: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
}));

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});
afterEach(() => vi.unstubAllGlobals());

it("lists root blog categories and opens a post through the shared explorer", async () => {
  const tree: Awaited<ReturnType<typeof getRecentContentTree>> = [
    {
      type: "folder",
      name: "study",
      path: "/study",
      children: [
        {
          type: "file",
          kind: "article",
          name: "example",
          path: "/study/example",
          extension: "post",
          frontmatter: {
            title: "스터디 기록",
            date: "2026-11-01",
            tags: [],
            description: "",
          },
        },
      ],
    },
  ];
  const fetchIndex = vi
    .fn()
    .mockResolvedValue(Response.json({ articles: tree }));
  vi.stubGlobal("fetch", fetchIndex);
  vi.mocked(getRecentContentTree).mockResolvedValueOnce(tree);
  render(await Cases(), { wrapper: ThemeProvider });
  expect(getRecentContentTree).toHaveBeenCalledWith(3);
  expect(screen.getByRole("link", { name: "스터디 기록" })).toHaveAttribute(
    "href",
    "/blog/study/example",
  );
  expect(fetchIndex).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("폴더로 글 찾기"));
  fireEvent.click(await screen.findByRole("button", { name: /study/ }));
  expect(fetchIndex).toHaveBeenCalledOnce();
  expect(screen.getAllByRole("link", { name: /스터디 기록/ })).toHaveLength(2);
});

it("still links to the blog if the index is empty", async () => {
  vi.mocked(getRecentContentTree).mockResolvedValueOnce([]);
  render(await Cases());
  expect(screen.getByText("표시할 글이 없어요.")).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: /블로그 전체 글 보기/ }),
  ).toHaveAttribute("href", "/blog");
});

it("keeps the blog link available when the public index cannot load", async () => {
  const error = new Error("Index unavailable");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(getRecentContentTree).mockRejectedValueOnce(error);
  try {
    render(await Cases());
    expect(
      screen.getByText("글 목록을 불러오지 못했어요."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /블로그 전체 글 보기/ }),
    ).toHaveAttribute("href", "/blog");
    expect(log).toHaveBeenCalledWith("Resume blog index read failed", error);
  } finally {
    log.mockRestore();
  }
});
