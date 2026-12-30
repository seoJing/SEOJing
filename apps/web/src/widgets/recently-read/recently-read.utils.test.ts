import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  getReadPosts,
  markAsRead,
  updateReadProgress,
  continueHref,
  clearReadPosts,
  toggleSaved,
} from "./recently-read.utils";

const STORAGE_KEY = "seojing-read-posts";

// ─── localStorage 기반 함수 ─────────────────────────────────────────

describe("getReadPosts", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });
  afterEach(() => vi.restoreAllMocks());

  it("returns empty array when no data", () => {
    expect(getReadPosts()).toEqual([]);
  });

  it("returns stored records", () => {
    const records = [{ href: "/blog/react", title: "React", readAt: 1000 }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    expect(getReadPosts()).toEqual(records);
  });

  it("returns empty array on invalid JSON", () => {
    localStorage.setItem(STORAGE_KEY, "bad");
    expect(getReadPosts()).toEqual([]);
  });

  it("returns empty array when localStorage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("fail");
    });
    const snapshot = getReadPosts();
    expect(snapshot).toEqual([]);
    expect(getReadPosts()).toBe(snapshot);
  });
});

describe("markAsRead", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });
  afterEach(() => vi.restoreAllMocks());

  it("adds a new read record", () => {
    markAsRead("/blog/react", "React");
    const posts = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(posts).toHaveLength(1);
    expect(posts[0].href).toBe("/blog/react");
    expect(posts[0].title).toBe("React");
    expect(posts[0].progress).toBe(0);
  });

  it("moves existing entry to front and preserves progress", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { href: "/blog/a", title: "A", readAt: 1, progress: 50 },
        { href: "/blog/b", title: "B", readAt: 2, progress: 0 },
      ]),
    );
    markAsRead("/blog/a", "A");
    const posts = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(posts[0].href).toBe("/blog/a");
    expect(posts[0].progress).toBe(50);
  });

  it("limits to 20 entries", () => {
    const existing = Array.from({ length: 25 }, (_, i) => ({
      href: `/blog/${i}`,
      title: `Post ${i}`,
      readAt: i,
      progress: 0,
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    markAsRead("/blog/new", "New");
    const posts = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(posts.length).toBeLessThanOrEqual(20);
    expect(posts[0].href).toBe("/blog/new");
  });

  it("silently ignores localStorage errors", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("fail");
    });
    expect(() => markAsRead("/blog/x", "X")).not.toThrow();
  });
});

describe("updateReadProgress", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });
  afterEach(() => vi.restoreAllMocks());

  it("updates progress for existing record", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { href: "/blog/a", title: "A", readAt: 1, progress: 10 },
      ]),
    );
    const previousSnapshot = getReadPosts();
    updateReadProgress("/blog/a", 75);
    const posts = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(posts[0].progress).toBe(75);
    expect(previousSnapshot[0]!.progress).toBe(10);
    expect(getReadPosts()).not.toBe(previousSnapshot);
  });

  it("keeps higher progress (never decreases)", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { href: "/blog/a", title: "A", readAt: 1, progress: 80 },
      ]),
    );
    updateReadProgress("/blog/a", 50);
    const posts = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(posts[0].progress).toBe(80);
  });

  it("does nothing for non-existent record", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ href: "/blog/a", title: "A", readAt: 1 }]),
    );
    updateReadProgress("/blog/unknown", 50);
    const posts = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(posts).toHaveLength(1);
    expect(posts[0].href).toBe("/blog/a");
  });
});

it("ignores corrupt history, including a repeated invalid snapshot", () => {
  localStorage.setItem(STORAGE_KEY, "{}");
  expect(getReadPosts()).toEqual([]);
  localStorage.setItem(STORAGE_KEY, "[");
  expect(getReadPosts()).toEqual([]);
  expect(getReadPosts()).toEqual([]);
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([{ href: "javascript:bad", title: "x", readAt: 1 }]),
  );
  expect(getReadPosts()).toEqual([]);
});

it("preserves a reading anchor until readers advance and separates bookmarks", () => {
  localStorage.clear();
  const href = "/blog/slug";
  markAsRead(href, "제목");
  updateReadProgress(href, 40, "헤딩-1");
  updateReadProgress(href, 30, "다른-절");
  markAsRead(href, "수정 제목");
  const record = getReadPosts()[0]!;
  expect(continueHref(record)).toBe(href + "#" + encodeURIComponent("헤딩-1"));
  expect(continueHref({ ...record, anchor: undefined })).toBe(
    href + "?resume=40",
  );
  updateReadProgress(href, 101);
  expect(continueHref(getReadPosts()[0]!)).toBe(href);
  expect(toggleSaved(href)).toBe(true);
  expect(clearReadPosts()).toBe(true);
  expect(getReadPosts()).toEqual([]);
  expect(localStorage.getItem("seojing-saved-posts")).toContain(href);
  toggleSaved(href);
  expect(localStorage.getItem("seojing-saved-posts")).toBe("[]");
});

it("returns failure for disabled storage", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  try {
    expect(toggleSaved("/blog/read")).toBe(false);
  } finally {
    vi.restoreAllMocks();
  }
});
