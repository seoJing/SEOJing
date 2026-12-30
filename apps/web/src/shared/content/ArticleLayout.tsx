import type { ReactNode } from "react";
import { Prose, ReadingHeader } from "@app/design-system";
import { formatDateOnly, type ContentFrontmatter } from "@app/utils";
import { archiveHref, topicName } from "@/features/blog/archive";
import { profile } from "@/features/resume/content/site";
import { SummaryVideo } from "@/widgets/summary-video";

/** Public view and CMS preview share the exact same reading surface. */
export function ArticleLayout({
  slug,
  frontmatter,
  readingTime,
  children,
}: {
  slug: string;
  frontmatter: ContentFrontmatter;
  readingTime: number;
  children: ReactNode;
}) {
  const { title, date, updated, description, category, summaryVideo } =
    frontmatter;
  const parts = slug.split("/");
  const topic = topicName(
    category?.trim() || (parts.length > 1 ? parts[0]! : "기타"),
  );
  return (
    <article className="journal-article" data-article-surface>
      <ReadingHeader
        title={title}
        description={description}
        eyebrow={
          <nav aria-label="글 위치">
            <a href="/blog">블로그</a>
            <span aria-hidden> / </span>
            <a href={archiveHref("/blog", { topic })}>{topic}</a>
            {parts.length > 2 && (
              <>
                <span aria-hidden> / </span>
                <a href={"/blog/" + parts.slice(0, -1).join("/")}>
                  {parts.at(-2)!.replaceAll("-", " ")}
                </a>
              </>
            )}
          </nav>
        }
        byline={
          <>
            <a href="/#profile-contents">
              <img src={profile.photo} alt="" width={32} height={32} />
              {profile.name}
            </a>
            <time dateTime={date}>{formatDateOnly(date)}</time>
            <span>{readingTime}분 읽기</span>
            {updated && formatDateOnly(updated) !== formatDateOnly(date) && (
              <span>
                수정 <time dateTime={updated}>{formatDateOnly(updated)}</time>
              </span>
            )}
          </>
        }
      />
      <SummaryVideo video={summaryVideo} title={title} />
      <Prose data-article-content>{children}</Prose>
    </article>
  );
}
