import type { ContentNode } from "@app/utils";

export function BlogCategoryLinks({
  contentTree,
}: {
  contentTree: ContentNode[];
}) {
  return (
    <nav aria-label="분야별 글 목록" className="flex flex-wrap gap-2">
      {contentTree
        .filter((node) => node.type === "folder")
        .map((folder) => (
          <a
            key={folder.path}
            href={`/blog${folder.path}`}
            className="rounded-full border border-foreground/15 px-3 py-1.5 text-sm hover:border-foreground/40"
          >
            {folder.name}
          </a>
        ))}
    </nav>
  );
}
