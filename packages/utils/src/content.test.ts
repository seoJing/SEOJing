import { describe, it, expect } from "vitest";
import { getItemsForPath, type ContentTree } from "./content-types";
import { calculateReadingTime } from "./reading-time";

// ─── calculateReadingTime ───────────────────────────────────────────

describe("calculateReadingTime", () => {
  it("returns 1 for very short text", () => {
    expect(calculateReadingTime("짧은 글")).toBe(1);
  });

  it("returns 1 for empty text", () => {
    expect(calculateReadingTime("")).toBe(1);
  });

  it("calculates based on 500 chars/min for Korean text", () => {
    const text = "가".repeat(1000);
    expect(calculateReadingTime(text)).toBe(2);
  });

  it("ignores whitespace in character count", () => {
    const text = "가 ".repeat(500);
    // 500 '가' chars + 500 spaces → only 500 non-whitespace = 1 min
    expect(calculateReadingTime(text)).toBe(1);
  });

  it("rounds to nearest minute", () => {
    // 750 chars → 750/500 = 1.5 → round = 2
    const text = "가".repeat(750);
    expect(calculateReadingTime(text)).toBe(2);
  });

  it("returns minimum 1 even for very short content", () => {
    expect(calculateReadingTime("a")).toBe(1);
  });
});

// ─── getItemsForPath ────────────────────────────────────────────────

describe("getItemsForPath", () => {
  const tree: ContentTree = [
    {
      name: "study",
      type: "folder",
      path: "/study",
      children: [
        {
          name: "hooks",
          type: "folder",
          path: "/study/hooks",
          children: [
            {
              name: "useState",
              type: "file",
              path: "/study/hooks/useState",
              extension: "post",
            },
          ],
        },
        {
          name: "intro",
          type: "file",
          path: "/study/intro",
          extension: "post",
        },
      ],
    },
    {
      name: "blog",
      type: "file",
      path: "/blog",
      extension: "post",
    },
  ];

  it("returns root tree for '/'", () => {
    expect(getItemsForPath(tree, "/")).toBe(tree);
  });

  it("returns root tree for empty string", () => {
    expect(getItemsForPath(tree, "")).toBe(tree);
  });

  it("returns children of a top-level folder", () => {
    const items = getItemsForPath(tree, "/study");
    expect(items).toHaveLength(2);
    expect(items[0]!.name).toBe("hooks");
  });

  it("returns children of a nested folder", () => {
    const items = getItemsForPath(tree, "/study/hooks");
    expect(items).toHaveLength(1);
    expect(items[0]!.name).toBe("useState");
  });

  it("returns empty array for non-existent path", () => {
    expect(getItemsForPath(tree, "/nonexistent")).toEqual([]);
  });

  it("returns empty array when targeting a file (not folder)", () => {
    expect(getItemsForPath(tree, "/blog")).toEqual([]);
  });
});
