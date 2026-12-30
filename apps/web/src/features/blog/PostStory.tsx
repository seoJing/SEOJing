import { PrintCover, Story, type StoryProps } from "@app/design-system";
import { formatDateOnly } from "@app/utils";
import { IoArrowForward } from "react-icons/io5";
import { SaveButton } from "./SaveButton";
import { editorialSrcSet } from "@/shared/content/article-metadata";
import type { Post } from "./archive";

export function PostStory({
  post,
  variant = "row",
  canSave = true,
}: {
  post: Post;
  variant?: StoryProps["variant"];
  canSave?: boolean;
}) {
  const feature = variant === "feature";
  const compact = variant === "compact";
  const artwork = !compact && (post.cover?.src || variant !== "row");
  const srcSet = post.cover?.src ? editorialSrcSet(post.cover.src) : undefined;
  const sizes = feature
    ? "(max-width: 767px) 94vw, (max-width: 1152px) 48vw, 544px"
    : variant === "card"
      ? "(max-width: 767px) 94vw, (max-width: 1152px) 32vw, 360px"
      : "(max-width: 767px) 96px, 264px";
  const image =
    artwork &&
    (post.cover?.src ? (
      <img
        src={post.cover.src}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        loading={feature ? "eager" : "lazy"}
        fetchPriority={feature ? "high" : "auto"}
        alt={post.cover.alt ?? ""}
        width="1200"
        height="800"
        decoding="async"
      />
    ) : (
      <PrintCover seed={post.href} />
    ));
  return (
    <Story
      href={post.href}
      title={post.title}
      description={compact ? undefined : post.description}
      variant={variant}
      image={image}
      eyebrow={
        !compact && (
          <>
            {feature && <span className="journal-new">새 글</span>}
            <span>{post.topic}</span>
            <time dateTime={post.date}>{formatDateOnly(post.date)}</time>
          </>
        )
      }
      meta={
        feature ? (
          <span className="journal-read">
            글 읽기 <IoArrowForward aria-hidden />
          </span>
        ) : compact ? (
          <>
            {post.topic} · {formatDateOnly(post.date)}
          </>
        ) : (
          post.tags.slice(0, 3).map((tag) => <span key={tag}>#{tag}</span>)
        )
      }
      action={canSave && <SaveButton href={post.href} title={post.title} />}
    />
  );
}
