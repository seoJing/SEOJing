import { cache } from "react";
import { notFound } from "next/navigation";
import { ArticleContentView } from "@/shared/content/ArticleContentView";
import { ArticleOutline } from "@/shared/content/ArticleOutline";
import { getContentTree, isSlugFolder, loadContent } from "@/shared/config";
import { QuoteCard } from "@/features/quote-card/QuoteCard";
import { archiveMetadata } from "@/features/blog/archive-metadata";
import { Archive } from "@/features/blog/BlogArchive";
import { archiveHref, type SearchParams } from "@/features/blog/archive";
import { PostExplorer } from "@/widgets/post-explorer/PostExplorer";
import {
  getItemsForPath,
  toExplorerItems,
} from "@/widgets/post-explorer/post-explorer.utils";
import { cases, projects, profile } from "@/features/resume/content/site";
import { Tag } from "@app/design-system";
import { ArticleToolbar } from "@/widgets/article-toolbar/ArticleToolbar";
import { ArticleAnalytics } from "@/widgets/article-analytics";
import type { Metadata } from "vinext/shims/metadata";
import { buildArticleMetadata } from "@/shared/seo/metadata";
import { getArticleDescription } from "@/shared/seo/content";
import { articleJsonLd, breadcrumbJsonLd, JsonLd } from "@/shared/seo/json-ld";

interface BlogPostPageProps {
  params: Promise<{ slug: string[] }>;
  searchParams?: Promise<SearchParams>;
}

// Routing and the article folder share the index. A failed index query must
// not prevent a direct article link from reaching D1 or the public API.
const readPath = cache(async (key: string) => {
  const slug = key.split("/");
  const tree = await getContentTree().catch((error: unknown) => {
    console.error("Article index unavailable", error);
    return null;
  });
  if (tree && isSlugFolder(slug, tree))
    return { kind: "folder" as const, tree };
  const content = await loadContent(slug);
  if (!tree && !content) throw new Error("Public article index is unavailable");
  return { kind: "post" as const, tree: tree ?? [], content };
});

export async function generateMetadata({
  params,
  searchParams,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const route = await readPath(slug.join("/")).catch(() => null);
  if (!route)
    return {
      title: "잠시 후 다시 시도해 주세요",
      robots: { index: false, follow: false },
    };
  if (route.kind === "folder") return archiveMetadata(slug, await searchParams);
  const { content } = route;
  if (!content) {
    return {
      title: "글을 찾을 수 없습니다",
      robots: { index: false, follow: false },
    };
  }

  return buildArticleMetadata(slug, content.frontmatter, content.source);
}

export default async function BlogPostPage({
  params,
  searchParams,
}: BlogPostPageProps) {
  const { slug } = await params;
  const route = await readPath(slug.join("/"));
  const { tree } = route;
  if (route.kind === "folder") {
    return (
      <>
        <JsonLd data={breadcrumbJsonLd(slug)} />
        <Archive tree={tree} params={await searchParams} root={slug} />
      </>
    );
  }
  const { content } = route;
  if (!content) notFound();

  const key = slug.join("/");
  const href = "/blog/" + key;
  const { frontmatter, outline } = content;
  const folderPath = "/" + slug.slice(0, -1).join("/");
  const entries = toExplorerItems(getItemsForPath(tree, folderPath));
  const evidence = cases.find((item) =>
    item.links.some(([, url]) => new URL(url).pathname === href),
  );
  const project = projects.find(
    (p) => "/projects/" + p.id === evidence?.href.split("#")[0],
  );
  const description = getArticleDescription(frontmatter, content.source);
  return (
    <>
      <JsonLd
        data={[
          articleJsonLd(slug, frontmatter, description),
          breadcrumbJsonLd(slug),
        ]}
      />
      <div className="journal-reader">
        <ArticleAnalytics slug={key} title={frontmatter.title} />
        <ArticleToolbar
          slug={key}
          title={frontmatter.title}
          cover={frontmatter.cover?.src}
        />
        {outline.length > 0 && <ArticleOutline groups={outline} />}
        <ArticleContentView content={content} />
      </div>
      <div className="journal-after">
        <div className="journal-extras">
          {frontmatter.tags.length > 0 && (
            <nav className="journal-tags" aria-label="같은 태그의 글">
              {frontmatter.tags.map((tag) => (
                <a key={tag} href={archiveHref("/blog", { tag })}>
                  <Tag>#{tag}</Tag>
                </a>
              ))}
            </nav>
          )}
          <QuoteCard
            slug={key}
            title={frontmatter.title}
            author={profile.name}
          />
        </div>
        {project && evidence && (
          <a href={evidence.href} className="journal-project">
            <small>이력서에서 프로젝트 보기 ↗</small>
            <strong>
              {project.title} · {evidence.title}
            </strong>
          </a>
        )}
        {entries.length > 0 && (
          <PostExplorer
            key={key}
            rootPath={folderPath}
            wayFindingPath={href}
            initialItems={entries}
          />
        )}
        <div className="journal-after__links">
          <a href="/blog">← 전체 글 보기</a>
          <a
            href={`/ops/articles/edit?slug=${encodeURIComponent(key)}`}
            rel="nofollow"
            title="Cloudflare Access 로그인 필요"
          >
            관리자용 글 수정
          </a>
        </div>
      </div>
    </>
  );
}
