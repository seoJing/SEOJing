import { ReadingHeader, Tag } from "@app/design-system";
import { formatDateOnly } from "@app/utils";
import type { ArticleHeaderProps } from "./article.types";

function ArticleDate({ value }: { value: Date | string }) {
  return (
    <time dateTime={typeof value === "string" ? value : value.toISOString()}>
      {formatDateOnly(value)}
    </time>
  );
}

export function ArticleHeader({
  title,
  date,
  updated,
  tags,
  author,
  readingTime,
  ...props
}: ArticleHeaderProps) {
  return (
    <ReadingHeader
      {...props}
      title={title}
      eyebrow={
        tags?.length ? (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </div>
        ) : undefined
      }
      byline={
        <>
          {author && <strong>{author}</strong>}
          <ArticleDate value={date} />
          {updated && (
            <span>
              수정 <ArticleDate value={updated} />
            </span>
          )}
          {readingTime != null && <span>{readingTime}분 읽기</span>}
        </>
      }
    />
  );
}
