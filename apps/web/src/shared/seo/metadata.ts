import type { Metadata } from "vinext/shims/metadata";
import type { ContentFrontmatter } from "@app/utils";
import { absoluteUrl, blogUrl, siteConfig } from "@/shared/config/site";
import { folderTitle, getArticleDescription } from "./content";

const defaultOgImage = {
  url: siteConfig.logoPath,
  width: 800,
  height: 800,
  alt: "SEOJing 로고",
};

function imageForFrontmatter(frontmatter: ContentFrontmatter) {
  if (!frontmatter.cover?.src) return defaultOgImage;
  return {
    url: frontmatter.cover.src,
    ...(frontmatter.cover.src.startsWith("/images/editorial/")
      ? { width: 1200, height: 800 }
      : {}),
    alt: frontmatter.cover.alt || frontmatter.title,
  };
}

export function buildResumeMetadata(
  title: string,
  description: string,
  path: string,
  type: "website" | "article" = "website",
): Metadata {
  const url = absoluteUrl(path);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: siteConfig.name,
      images: [defaultOgImage],
      locale: siteConfig.locale,
      type,
    },
    twitter: {
      card: "summary",
      title,
      description,
      images: [siteConfig.logoPath],
    },
  };
}

export function buildSiteMetadata(): Metadata {
  return {
    title: {
      default: siteConfig.title,
      template: `%s | ${siteConfig.name}`,
    },
    description: siteConfig.description,
    metadataBase: new URL(siteConfig.origin),
    authors: [siteConfig.author],
    creator: siteConfig.author.name,
    publisher: siteConfig.author.name,
    alternates: {
      canonical: absoluteUrl("/"),
      types: {
        "application/rss+xml": absoluteUrl(siteConfig.rssPath),
      },
    },
    openGraph: {
      title: siteConfig.title,
      description: siteConfig.description,
      url: absoluteUrl("/"),
      siteName: siteConfig.name,
      images: [defaultOgImage],
      locale: siteConfig.locale,
      type: "website",
    },
    twitter: {
      card: "summary",
      title: siteConfig.title,
      description: siteConfig.description,
      images: [siteConfig.logoPath],
    },
  };
}

export function buildArchiveMetadata(
  slug: string[],
  options: {
    label?: string;
    page?: number;
    search?: string;
    noindex?: boolean;
  } = {},
): Metadata {
  const base = slug.length ? folderTitle(slug) + " 글 목록" : "기술 블로그";
  const title =
    (options.label ?? base) +
    (options.page && options.page > 1 ? " · " + options.page + "페이지" : "");
  const description = slug.length
    ? "서진규의 기술 블로그에서 " + folderTitle(slug) + " 관련 글을 모았습니다."
    : "웹 성능, 접근성, 협업 도구와 AI를 다룹니다. 프론트엔드 개발자 서진규가 서비스를 만들고 운영한 과정을 기록합니다.";
  const url =
    (slug.length ? blogUrl(slug) : absoluteUrl("/blog")) +
    (options.search ?? "");
  return {
    title,
    description,
    ...(options.noindex && { robots: { index: false, follow: true } }),
    alternates: {
      canonical: url,
      types: { "application/rss+xml": absoluteUrl(siteConfig.rssPath) },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: siteConfig.name,
      images: [defaultOgImage],
      locale: siteConfig.locale,
      type: "website",
    },
    twitter: {
      card: "summary",
      title,
      description,
      images: [siteConfig.logoPath],
    },
  };
}

export function buildArticleMetadata(
  slug: string[],
  frontmatter: ContentFrontmatter,
  source: string,
): Metadata {
  const description = getArticleDescription(frontmatter, source);
  const url = blogUrl(slug);
  const tags = frontmatter.tags ?? [];
  const articleImage = imageForFrontmatter(frontmatter);

  return {
    title: frontmatter.title,
    description,
    keywords: tags,
    alternates: { canonical: url },
    openGraph: {
      title: frontmatter.title,
      description,
      url,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: "article",
      publishedTime: frontmatter.date,
      ...(frontmatter.updated && { modifiedTime: frontmatter.updated }),
      authors: [siteConfig.author.name],
      images: [articleImage],
    },
    twitter: {
      card: "summary_large_image",
      title: frontmatter.title,
      description,
      images: [articleImage.url],
    },
  };
}
