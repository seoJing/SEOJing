import type { ContentTree, ContentFrontmatter } from "@app/utils";
import { flattenContentTree } from "@/shared/seo/content";

export interface Post extends ContentFrontmatter {
  href: string;
  topic: string;
}

const names = new Map([
  ["seojing", "SEOJing"],
  ["okayjing", "okayJing"],
  ["clab", "C-Lab"],
  ["c-lab", "C-Lab"],
  ["kd-team", "KD Team"],
  ["kd team", "KD Team"],
  ["study", "스터디"],
  ["spot", "SPOT"],
]);
export function topicName(name: string) {
  return names.get(name.toLowerCase()) ?? name;
}

export function postsFromTree(tree: ContentTree): Post[] {
  return flattenContentTree(tree).map(({ path, slugParts, frontmatter }) => ({
    ...frontmatter,
    href: "/blog" + path,
    topic: topicName(frontmatter.category?.trim() || slugParts[0] || "기타"),
  }));
}

export type ArchiveQuery = {
  topic?: string;
  tag?: string;
  q?: string;
  page?: string;
  view?: string;
};
export type SearchParams = Record<string, string | string[] | undefined>;
export function archiveQuery(params: SearchParams): ArchiveQuery {
  function single(key: string) {
    const value = params[key];
    return typeof value === "string" ? value.trim().slice(0, 160) : undefined;
  }
  return {
    topic: single("topic"),
    tag: single("tag"),
    q: single("q"),
    page: single("page"),
    view: single("view"),
  };
}

export function archiveHref(base: string, query: ArchiveQuery) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query))
    if (value) search.set(key, value);
  return search.size ? base + "?" + search.toString() : base;
}

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase();
}

export function matchingPosts(posts: Post[], { q, topic, tag }: ArchiveQuery) {
  const words = normalize(q ?? "")
    .split(/\s+/)
    .filter(Boolean);
  return posts.filter((post) => {
    if (topic && post.topic !== topic) return false;
    if (tag && !post.tags.some((t) => normalize(t) === normalize(tag)))
      return false;
    if (!words.length) return true;
    const text = normalize(
      [post.title, post.topic, post.description, ...post.tags].join(" "),
    );
    return words.every((word) => text.includes(word));
  });
}

export function archivePage(posts: Post[], query: ArchiveQuery) {
  const results = matchingPosts(posts, query);
  const size = 13;
  const pages = Math.max(1, Math.ceil(results.length / size));
  const requested = Number(query.page);
  const page =
    Number.isSafeInteger(requested) && requested > 0
      ? Math.min(pages, requested)
      : 1;
  return {
    page,
    pages,
    total: results.length,
    visible: results.slice((page - 1) * size, page * size),
  };
}
