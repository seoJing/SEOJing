import { cache } from "react";
import { isArticleSlug } from "@/shared/content/native-document";
import type { ContentTree } from "@app/utils";
import {
  loadBackendArticleContentResult,
  toBackendArticleContentData,
} from "@/shared/content/backend-article";
import type { BackendArticleContentData as ContentData } from "@/shared/content/backend-article";
import {
  getPublicContentTree,
  readPublicArticle,
} from "@/shared/content/public-article-store";

export { getPublicContentTree as getContentTree };
export { getRecentContentTree } from "@/shared/content/public-article-store";
export type { ContentData };

export async function loadContent(slug: string[]): Promise<ContentData | null> {
  return loadByKey(slug.join("/"));
}

const loadByKey = cache(async (key: string): Promise<ContentData | null> => {
  if (!isArticleSlug(key)) return null;
  let snapshotFailed = false;
  try {
    const article = await readPublicArticle(key);
    if (article) return toBackendArticleContentData(article);
  } catch (error) {
    snapshotFailed = true;
    console.error("Public article snapshot read failed", { slug: key, error });
  }
  const result = await loadBackendArticleContentResult(key);
  if (result.status === "found") return result.data;
  // An empty, healthy public table is authoritative. When both sources fail,
  // let the reader retry instead of treating the outage as a deleted article.
  if (
    snapshotFailed &&
    (result.status === "unavailable" ||
      (result.status === "rejected" &&
        ![401, 403, 410].includes(result.httpStatus)))
  ) {
    throw new Error("Public article sources are unavailable");
  }
  return null;
});

export function isSlugFolder(
  slug: string[],
  contentTree: ContentTree,
): boolean {
  let current: ContentTree = contentTree;
  for (const segment of slug) {
    const folder = current.find(
      (n) => n.type === "folder" && n.name === segment,
    );
    if (!folder?.children) return false;
    current = folder.children;
  }
  return true;
}
