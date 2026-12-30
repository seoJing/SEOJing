import { getItemsForPath } from "@app/utils";
import { getContentTree } from "@/shared/config";
import { buildArchiveMetadata } from "@/shared/seo/metadata";
import {
  archiveHref,
  archivePage,
  archiveQuery,
  postsFromTree,
  type SearchParams,
} from "./archive";

const labels = new Map([
  ["saved", "저장한 글"],
  ["recent", "최근 읽은 글"],
  ["folders", "폴더로 보기"],
]);

export async function archiveMetadata(
  root: string[],
  params: SearchParams = {},
) {
  const query = archiveQuery(params);
  const { q, topic, tag, view } = query;
  if (q || view) {
    // Keep private lists and search terms out of share previews and search indexes.
    return buildArchiveMetadata(root, {
      label: q ? "글 검색" : labels.get(view!),
      noindex: true,
    });
  }
  if (!query.page && !topic && !tag) return buildArchiveMetadata(root);
  const nodes = getItemsForPath(await getContentTree(), "/" + root.join("/"));
  const { page, total } = archivePage(postsFromTree(nodes), query);
  if (!total) return buildArchiveMetadata(root, { noindex: true });
  return buildArchiveMetadata(root, {
    label: tag ? "#" + tag : topic ? topic + " 글" : undefined,
    page,
    search: archiveHref("", {
      topic,
      tag,
      page: page > 1 ? String(page) : undefined,
    }),
  });
}
