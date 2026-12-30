import { calculateReadingTime } from "@app/utils";
import { BackendArticleBlocksContent } from "./article-body";
import { ArticleLayout } from "./ArticleLayout";
import type { BackendArticleContentData } from "./article-adapter";

/** The public page and editor share the complete content-to-layout adapter. */
export function ArticleContentView({
  content,
}: {
  content: BackendArticleContentData;
}) {
  return (
    <ArticleLayout
      slug={content.article.slug}
      frontmatter={content.frontmatter}
      readingTime={calculateReadingTime(content.source)}
    >
      <BackendArticleBlocksContent article={content.article} />
    </ArticleLayout>
  );
}
