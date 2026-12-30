export interface ContentCover {
  src?: string;
  alt?: string;
  caption?: string;
  kind?: "uploaded" | "generated" | "searched" | "fallback" | string;
}

export interface ContentSummaryVideo {
  src?: string;
  title?: string;
  caption?: string;
  poster?: string;
  subtitles?: string;
  provider?: "supertonic" | "edge" | string;
}

export interface ContentFrontmatter {
  category?: string;
  title: string;
  date: string;
  updated?: string;
  tags: string[];
  description: string;
  cover?: ContentCover;
  summaryVideo?: ContentSummaryVideo;
}

export interface ContentNode {
  name: string;
  type: "file" | "folder";
  // 공개 URL에서 /blog 다음에 오는 경로. 대소문자와 한글을 보존한다.
  path: string;
  extension?: string;
  kind?: "article";
  frontmatter?: ContentFrontmatter;
  children?: ContentNode[];
  itemCount?: number;
}

export type ContentTree = ContentNode[];

/**
 * ContentTree에서 특정 경로의 아이템 목록을 반환한다.
 *
 * @example
 * ```ts
 * getItemsForPath(tree, "/study/hooks"); // 해당 폴더의 children
 * ```
 */
export function getItemsForPath(
  tree: ContentTree,
  targetPath: string,
): ContentTree {
  if (targetPath === "/" || targetPath === "") {
    return tree;
  }

  const segments = targetPath.replace(/^\//, "").split("/");
  let current = tree;

  for (const segment of segments) {
    const folder = current.find(
      (node) => node.type === "folder" && node.name === segment,
    );
    if (!folder?.children) return [];
    current = folder.children;
  }

  return current;
}
