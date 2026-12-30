import type { ContentNode } from "@app/utils";
import type { ExplorerItem } from "@app/ui/file-explorer";

export { getItemsForPath } from "@app/utils";

/** ContentNode[]를 ExplorerItem[]로 변환 */
export function toExplorerItems(nodes: ContentNode[]): ExplorerItem[] {
  return nodes.map((node) => {
    if (node.type === "folder") {
      return {
        type: "folder" as const,
        name: node.name,
        itemCount: node.itemCount,
      };
    }
    return {
      type: "file" as const,
      name: node.frontmatter?.title ?? node.name,
      extension: node.extension ?? "",
      kind: node.kind,
      href: "/blog" + node.path,
    };
  });
}

/** 열람 기록은 서버에서 내려온 폴더와 탐색 중 불러온 폴더에 동일하게 적용한다. */
export function markVisited(
  items: ExplorerItem[],
  visited: Set<string>,
): ExplorerItem[] {
  return items.map((item) =>
    item.type === "file" ? { ...item, visited: visited.has(item.href) } : item,
  );
}
