import type { ContentNode, ContentTree } from "@app/utils";
import { blogUrl, siteConfig } from "@/shared/config/site";

export interface SeoContentEntry {
  slug: string;
  slugParts: string[];
  path: string;
  url: string;
  frontmatter: NonNullable<ContentNode["frontmatter"]>;
}

export function flattenContentTree(nodes: ContentTree): SeoContentEntry[] {
  const entries: (SeoContentEntry & { sortTime: number })[] = [];

  function walk(currentNodes: ContentTree) {
    for (const node of currentNodes) {
      if (node.type === "folder") {
        walk(node.children ?? []);
        continue;
      }

      if (!node.frontmatter) continue;
      const slug = node.path.startsWith("/") ? node.path.slice(1) : node.path;
      const slugParts = slug.split("/").filter(Boolean);
      entries.push({
        sortTime: Date.parse(node.frontmatter.date) || 0,
        slug,
        slugParts,
        path: node.path,
        url: blogUrl(slugParts),
        frontmatter: node.frontmatter,
      });
    }
  }

  walk(nodes);
  return entries.sort(
    (a, b) => b.sortTime - a.sortTime || a.slug.localeCompare(b.slug),
  );
}

export function normalizeDate(value: string | undefined): string {
  if (!value) return "";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toISOString();
}

export function getArticleDescription(
  frontmatter: SeoContentEntry["frontmatter"],
  source: string,
): string {
  return (
    frontmatter.description ||
    source.replace(/\s+/g, " ").trim().slice(0, 160) ||
    siteConfig.description
  );
}

export function folderTitle(slug: string[]): string {
  if (slug.length === 0) return "블로그";
  return slug
    .map((segment) =>
      segment
        .split(/[-_]/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" "),
    )
    .join(" / ");
}
