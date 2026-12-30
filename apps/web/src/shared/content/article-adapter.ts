import type { ContentFrontmatter } from "@app/utils";
import { articleMetadata } from "./article-metadata";
import {
  documentPlainText,
  getArticleOutline,
  type ArticleOutlineGroup,
} from "./native-document";

export interface BackendArticleApiResponse {
  slug: string;
  title: string;
  description: string | null;
  category?: string;
  tags?: string[];
  cover?: { src: string; alt: string; caption?: string; kind?: string } | null;
  displayDate?: string | null;
  displayUpdatedAt?: string | null;
  summaryVideo?: ContentFrontmatter["summaryVideo"] | null;
  publishedAt: string | null;
  updatedAt: string;
  toc?: Array<{ id: string; depth: number; text: string }>;
  assets?: Array<{
    kind: string;
    url: string;
    altText: string | null;
    mimeType: string | null;
    width: number | null;
    height: number | null;
  }>;
  body: {
    html: string;
    document?: unknown | null;
    blocks?: Array<{
      id: string;
      type: string;
      sortOrder: number;
      content: unknown;
      plainText: string | null;
    }>;
  };
}

export interface BackendArticleContentData {
  frontmatter: ContentFrontmatter;
  source: string;
  article: BackendArticleApiResponse;
  outline: ArticleOutlineGroup[];
}

export function toBackendArticleContentData(
  article: BackendArticleApiResponse,
): BackendArticleContentData {
  const nativeText = documentPlainText(article.body.document);
  const legacySummary = nativeText ? null : firstPlainText(article);
  const source =
    nativeText ||
    htmlToPlainText(article.body.html) ||
    legacySummary ||
    article.title;
  const frontmatter = articleMetadata(article);
  return {
    article,
    frontmatter: {
      ...frontmatter,
      description:
        frontmatter.description || legacySummary || source.slice(0, 160),
      ...(article.summaryVideo ? { summaryVideo: article.summaryVideo } : {}),
    },
    outline: getArticleOutline(article.body.document),
    source,
  };
}

function firstPlainText(article: BackendArticleApiResponse): string | null {
  return (
    article.body.blocks
      ?.map((block) => block.plainText?.trim())
      .find((text): text is string => Boolean(text)) ?? null
  );
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
