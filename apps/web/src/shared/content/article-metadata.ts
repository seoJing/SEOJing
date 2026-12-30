import type { ContentCover, ContentFrontmatter } from "@app/utils";
import type { BackendArticleApiResponse } from "./article-adapter";

// Optional local artwork for published articles. The editor always has final say.
const illustrations = new Map<string, [file: string, alt: string]>([
  [
    "kd-team/otp/galaxy-whale-pdfjs-tohex",
    ["whale", "브라우저 창에서 종이 문서와 함께 뛰어오르는 고래"],
  ],
  [
    "seojing/engineering/worker-1102-list-rendering-cost",
    ["cloud", "구름과 번개 바늘이 달린 초시계"],
  ],
  [
    "seojing/engineering/article-load-failure-semantics",
    ["routes", "서로 다른 두 방향을 가리키는 표지판"],
  ],
  [
    "kd-team/otp/review-rules-agent-harness-ownership",
    ["review", "리뷰 문서에 확인 표시를 남기는 펜"],
  ],
]);

const coverPaths = new Set(
  [...illustrations.values()].map(
    ([file]) => "/images/editorial/" + file + ".webp",
  ),
);
export function editorialSrcSet(src: string) {
  if (!coverPaths.has(src)) return undefined;
  const base = src.slice(0, -5);
  return base + "-480.webp 480w, " + base + "-768.webp 768w, " + src + " 1200w";
}

export function resolveCover(
  slug: string,
  cover?: ContentCover | null,
): ContentCover | undefined {
  if (cover?.src?.trim()) return cover;
  const art = illustrations.get(slug);
  if (art)
    return {
      src: `/images/editorial/${art[0]}.webp`,
      alt: art[1],
      kind: "generated",
    };
}

export function articleMetadata(
  article: Omit<BackendArticleApiResponse, "body">,
): ContentFrontmatter {
  const cover = resolveCover(article.slug, article.cover);
  return {
    title: article.title,
    date: article.displayDate || article.publishedAt || article.updatedAt,
    description: article.description?.trim() ?? "",
    tags: article.tags ?? [],
    ...(article.category && { category: article.category }),
    ...(article.displayUpdatedAt?.trim() && {
      updated: article.displayUpdatedAt,
    }),
    ...(cover && { cover }),
  };
}
