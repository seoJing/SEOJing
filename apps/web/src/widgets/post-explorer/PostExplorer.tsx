"use client";

import { useState } from "react";
import { FileExplorer, type ExplorerItem } from "@app/ui/file-explorer";
import { Button } from "@app/design-system";
import type { ContentTree } from "@app/utils";
import { usePublicIndex } from "@/features/blog/usePublicIndex";
import { useReadPosts } from "@/widgets/recently-read/recently-read.utils";
import {
  getItemsForPath,
  markVisited,
  toExplorerItems,
} from "./post-explorer.utils";

type PostExplorerProps = { rootPath?: string } & (
  | { contentTree: ContentTree; initialItems?: never; wayFindingPath?: never }
  | {
      contentTree?: never;
      initialItems: ExplorerItem[];
      wayFindingPath: string;
    }
);

/** Archives already have a tree. An article sends only its own directory until the reader navigates. */
export function PostExplorer({
  rootPath = "/",
  wayFindingPath,
  contentTree,
  initialItems,
}: PostExplorerProps) {
  const label = initialItems ? "관련 글" : "포스트 목록";
  const [requestedPath, setPath] = useState(rootPath);
  const browsing = requestedPath !== rootPath;
  const { state, retry } = usePublicIndex(!contentTree && browsing);
  const tree = contentTree ?? (state.status === "ready" ? state.tree : null);
  // Keep the first directory usable during a slow or failed request.
  const currentPath = tree ? requestedPath : rootPath;
  const items = tree
    ? toExplorerItems(getItemsForPath(tree, currentPath))
    : (initialItems ?? []);
  const visited = new Set(useReadPosts().map((post) => post.href));
  return (
    <section
      className={initialItems ? "journal-related" : "flex flex-col gap-4"}
      id={initialItems ? "related-posts" : undefined}
      aria-label={label}
      data-presentation-skip
    >
      {initialItems ? (
        <div className="journal-related__header">
          <h2>{label}</h2>
          {browsing && (
            <Button variant="ghost" size="sm" onClick={() => setPath(rootPath)}>
              이 글의 폴더
            </Button>
          )}
        </div>
      ) : (
        <h2 className="sr-only">{label}</h2>
      )}
      {browsing &&
        !tree &&
        (state.status === "error" ? (
          <p role="alert">
            글 목록을 불러오지 못했어요.{" "}
            <Button variant="secondary" size="sm" onClick={retry}>
              다시 시도
            </Button>
          </p>
        ) : (
          <p role="status">글 목록을 불러오는 중…</p>
        ))}
      <FileExplorer
        items={markVisited(items, visited)}
        currentPath={currentPath}
        homePath={initialItems ? "/" : rootPath}
        wayFindingPath={wayFindingPath}
        onNavigate={setPath}
      />
    </section>
  );
}
