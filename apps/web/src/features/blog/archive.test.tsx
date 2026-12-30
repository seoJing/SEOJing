import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ContentNode, ContentTree } from "@app/utils";
import { archiveMetadata } from "./archive-metadata";
import { Archive } from "./BlogArchive";
import { PostStory } from "./PostStory";
import {
  archiveHref,
  archivePage,
  archiveQuery,
  matchingPosts,
  postsFromTree,
  topicName,
} from "./archive";
import {
  markAsRead,
  toggleSaved,
  updateReadProgress,
} from "@/widgets/recently-read/recently-read.utils";

vi.mock("@/shared/config", () => ({ getContentTree: async () => tree }));
vi.mock("@/widgets/post-explorer/PostExplorer", () => ({
  PostExplorer: ({ rootPath }: { rootPath: string }) => <p>폴더 {rootPath}</p>,
}));

function file(name: string, n: number, category?: string): ContentNode {
  return {
    type: "file",
    name,
    path: "/" + name,
    kind: "article",
    frontmatter: {
      title: "기록 " + n,
      date: new Date(Date.UTC(2026, 11, 30 - n)).toISOString(),
      tags: [n % 2 === 0 ? "React" : "CSS", "개발"],
      description: "한글 문장 " + n,
      category,
      ...(n === 0 && { cover: { src: "/a.webp", alt: "소개" } }),
    },
  };
}
const files = Array.from({ length: 76 }, (_, n) =>
  file("SEOJing/cms/post-" + n, n),
);
const tree: ContentTree = [
  {
    type: "folder",
    name: "SEOJing",
    path: "/SEOJing",
    children: [
      { type: "folder", name: "cms", path: "/SEOJing/cms", children: files },
    ],
  },
  file("study/foo", 90, "Study"),
];
const posts = postsFromTree(tree);
beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("publication index", () => {
  it("merges labels without rewriting case-sensitive URLs and matches every search word", () => {
    const rows = postsFromTree([
      file("seojing/q", 2),
      file("SEOJing/Q", 1, "SEOJing"),
      file("other/1", 3, "새 카테고리"),
    ]);
    expect(rows.map((p) => p.href)).toEqual([
      "/blog/SEOJing/Q",
      "/blog/seojing/q",
      "/blog/other/1",
    ]);
    expect(new Set(rows.map((p) => p.topic))).toEqual(
      new Set(["SEOJing", "새 카테고리"]),
    );
    expect(matchingPosts(rows, { q: "한글   Ｒｅａｃｔ 서적" })).toHaveLength(
      0,
    );
    expect(
      matchingPosts(rows, { q: "한글 Ｒｅａｃｔ", topic: "SEOJing" }),
    ).toEqual([rows[1]]);
    expect(matchingPosts(rows, { tag: "React", topic: "새 카테고리" })).toEqual(
      [],
    );
    expect(matchingPosts(rows, { tag: "rea" })).toHaveLength(0);
    expect(matchingPosts(rows, { tag: "css" })).toHaveLength(2);
    expect(topicName("CLAB")).toBe("C-Lab");
  });
  it("preserves a shareable URL and handles bounds, duplicates and long input", () => {
    const query = archiveQuery({
      q: "  네트워크 & 캐시  ",
      tag: ["a", "b"],
      page: "-4",
      view: "",
    });
    const url = new URL(archiveHref("/blog", query), "https://seojing.com");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      q: "네트워크 & 캐시",
      page: "-4",
    });
    expect(archiveHref("/blog", {})).toBe("/blog");
    expect(archiveQuery({ q: "ㄱ".repeat(250) }).q).toHaveLength(160);
    expect(archivePage(posts, { page: "1.3" }).page).toBe(1);
    expect(archivePage(posts, { page: "999" })).toMatchObject({
      page: 6,
      pages: 6,
      total: 77,
    });
    expect(archivePage([], { page: "0" })).toEqual({
      visible: [],
      total: 0,
      page: 1,
      pages: 1,
    });
    const all = Array.from(
      { length: 6 },
      (_, index) => archivePage(posts, { page: String(index + 1) }).visible,
    ).flat();
    expect(all).toEqual(posts);
    expect(new Set(all.map((p) => p.href)).size).toBe(77);
  });
});

describe("archive routes", () => {
  it("renders one feature, three art cards, and rows with one link each", () => {
    const { container } = render(<Archive tree={tree} />);
    expect(container.querySelectorAll(".sj-story--feature")).toHaveLength(1);
    expect(
      container.querySelectorAll(".sj-story--card svg[viewBox='0 0 600 400']"),
    ).toHaveLength(3);
    expect(container.querySelectorAll(".sj-story--row")).toHaveLength(9);
    expect(screen.getByRole("img", { name: "소개" })).toHaveAttribute(
      "fetchpriority",
      "high",
    );
    expect(screen.getByRole("link", { name: "기록 0" })).toHaveAttribute(
      "href",
      posts[0]!.href,
    );
    expect(screen.getByRole("link", { name: "다음 페이지" })).toHaveAttribute(
      "href",
      "/blog?page=2",
    );
    expect(screen.queryByRole("link", { name: "이전 페이지" })).toBeNull();
    expect(screen.getByRole("link", { name: "스터디" })).toHaveAttribute(
      "href",
      archiveHref("/blog", { topic: "스터디" }),
    );
  });
  it("supports scoped nested folders and an explicit explorer view", () => {
    const { rerender } = render(<Archive tree={tree} root={["SEOJing"]} />);
    expect(screen.getByRole("link", { name: "cms" })).toHaveAttribute(
      "href",
      "/blog/SEOJing/cms",
    );
    rerender(
      <Archive
        tree={tree}
        root={["SEOJing", "cms"]}
        params={{ view: "folders" }}
      />,
    );
    expect(screen.getByText("폴더 /SEOJing/cms")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "목록으로 보기" })).toHaveAttribute(
      "href",
      "/blog/SEOJing/cms",
    );
    expect(screen.getByRole("link", { name: "SEOJing" })).toHaveAttribute(
      "href",
      "/blog/SEOJing",
    );
  });
  it("keeps filters across page changes and distinguishes an empty blog from no results", () => {
    const { rerender } = render(
      <Archive tree={tree} params={{ topic: "SEOJing", page: "6" }} />,
    );
    expect(screen.getByRole("heading", { name: "SEOJing 글" })).toBeVisible();
    expect(screen.getByRole("link", { name: "이전 페이지" })).toHaveAttribute(
      "href",
      "/blog?topic=SEOJing&page=5",
    );
    expect(screen.queryByRole("link", { name: "다음 페이지" })).toBeNull();
    rerender(<Archive tree={tree} params={{ tag: "react" }} />);
    expect(screen.getByText("#react")).toBeVisible();
    expect(screen.getByText("총 39편")).toBeVisible();
    rerender(<Archive tree={tree} params={{ q: "없음" }} />);
    expect(screen.getByText("‘없음’ 검색 결과")).toBeVisible();
    expect(screen.getByText("조건에 맞는 글이 없어요.")).toBeVisible();
    rerender(<Archive tree={[]} />);
    expect(screen.getByText("아직 공개한 글이 없어요.")).toBeVisible();
  });
  it("keeps the compact story variant text only", () => {
    const { container } = render(
      <PostStory post={posts[0]!} variant="compact" canSave={false} />,
    );
    expect(container.querySelector("img,button,p")).toBeNull();
  });
  it("saves, resumes and removes only published items without mixing history with bookmarks", () => {
    const [first, second] = [posts[0]!, posts[1]!];
    const { rerender } = render(
      <Archive tree={tree} params={{ view: "saved" }} />,
    );
    expect(screen.getByText("저장한 글이 없어요.")).toBeVisible();
    act(() => {
      toggleSaved(first.href);
      toggleSaved("/blog/removed");
      markAsRead(first.href, "옛 제목");
      updateReadProgress(first.href, 57, "읽기-4");
      markAsRead(second.href, second.title);
      updateReadProgress(second.href, 100);
    });
    const story = screen.getByRole("article");
    expect(within(story).getByRole("link")).toHaveAttribute(
      "href",
      first.href + "#" + encodeURIComponent("읽기-4"),
    );
    expect(within(story).getByText("57% · 이어 읽기")).toBeVisible();
    fireEvent.click(within(story).getByRole("button"));
    expect(screen.getByText("저장한 글이 없어요.")).toBeVisible();
    rerender(<Archive tree={tree} params={{ view: "recent" }} />);
    expect(screen.getByText("완독")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "읽은 기록 지우기" }));
    expect(screen.getByText("최근에 읽은 글이 없어요.")).toBeVisible();
  });
  it("keeps the displayed list intact when storage cannot be written", () => {
    markAsRead(posts[0]!.href, "x");
    render(<Archive tree={tree} params={{ view: "recent" }} />);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw Error("privacy");
    });
    fireEvent.click(screen.getByRole("button", { name: "읽은 기록 지우기" }));
    expect(screen.getByText("기록을 지울 수 없어요.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /글 저장/ }));
    expect(screen.getByText("이 브라우저에서 저장할 수 없어요.")).toBeVisible();
  });
});

describe("글 모음 검색 노출", () => {
  it("preserves a valid post page and normalizes a request past the last one", async () => {
    expect((await archiveMetadata([])).alternates?.canonical).toBe(
      "https://seojing.com/blog",
    );
    expect(
      (await archiveMetadata([], { page: "2" })).alternates?.canonical,
    ).toBe("https://seojing.com/blog?page=2");
    expect(
      (await archiveMetadata(["SEOJing"], { page: "999" })).alternates
        ?.canonical,
    ).toBe("https://seojing.com/blog/SEOJing?page=6");
    expect(
      (await archiveMetadata([], { tag: "React" })).alternates?.canonical,
    ).toBe("https://seojing.com/blog?tag=React");
    expect((await archiveMetadata([], { topic: "SEOJing" })).title).toBe(
      "SEOJing 글",
    );
  });
  it("leaves search terms and reading lists out of public metadata", async () => {
    for (const params of [
      { q: "personal-search" },
      { view: "saved" },
      { view: "recent" },
      { tag: "empty" },
    ]) {
      const meta = await archiveMetadata([], params);
      expect(JSON.stringify(meta)).not.toContain("personal-search");
      expect(meta.robots).toMatchObject({ index: false });
    }
  });
});
