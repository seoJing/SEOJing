import { afterEach, describe, expect, it, vi } from "vitest";
import { loadContent } from "./index";
import { readPublicArticle } from "@/shared/content/public-article-store";
import {
  loadBackendArticleContentResult,
  toBackendArticleContentData,
} from "@/shared/content/backend-article";

vi.mock("@/shared/content/public-article-store", () => ({
  readPublicArticle: vi.fn(),
  getPublicContentTree: vi.fn(),
  getRecentContentTree: vi.fn(),
}));
vi.mock("@/shared/content/backend-article", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/shared/content/backend-article")
  >()),
  loadBackendArticleContentResult: vi.fn(),
}));

const source = {
  slug: "study/post",
  title: "읽기 테스트",
  description: null,
  updatedAt: "2026-10-22",
  publishedAt: "2026-10-22",
  body: {
    html: "",
    document: {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "본문" }] },
      ],
    },
  },
};
const snapshot = vi.mocked(readPublicArticle);
const backend = vi.mocked(loadBackendArticleContentResult);
afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
});
describe("CMS publication reads", () => {
  it("uses an available snapshot and rejects invalid paths before any fetch", async () => {
    snapshot.mockResolvedValueOnce(source);
    expect(await loadContent([".."])).toBeNull();
    expect((await loadContent(["study", "post"]))?.article).toEqual(source);
    expect(snapshot).toHaveBeenCalledOnce();
    expect(backend).not.toHaveBeenCalled();
  });
  it("falls back to a published backend document on a D1 failure", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    snapshot.mockRejectedValueOnce(new Error("offline"));
    backend.mockResolvedValueOnce({
      status: "found",
      data: toBackendArticleContentData(source),
    });
    expect((await loadContent(["study", "post"]))?.source).toBe("본문");
  });
  it("keeps missing or nonpublic posts private and retries a complete outage", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    snapshot
      .mockResolvedValueOnce(null)
      .mockRejectedValue(new Error("offline"));
    backend
      .mockResolvedValueOnce({ status: "unavailable" })
      .mockResolvedValueOnce({ status: "not-found" })
      .mockResolvedValueOnce({ status: "rejected", httpStatus: 403 })
      .mockResolvedValueOnce({ status: "unavailable" });
    for (const slug of ["missing", "removed", "private"])
      expect(await loadContent([slug])).toBeNull();
    await expect(loadContent(["outage"])).rejects.toThrow(/unavailable/);
  });
});
