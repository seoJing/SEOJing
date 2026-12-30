import { Archive } from "@/features/blog/BlogArchive";
import type { SearchParams } from "@/features/blog/archive";
import { archiveMetadata } from "@/features/blog/archive-metadata";
import { getContentTree } from "@/shared/config";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  return archiveMetadata([], await searchParams);
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const [tree, params] = await Promise.all([getContentTree(), searchParams]);
  return <Archive tree={tree} params={params} />;
}
