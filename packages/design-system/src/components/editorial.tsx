import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cx } from "./cx.js";

export function Wordmark({ logo, name }: { logo: string; name: string }) {
  return (
    <span className="sj-wordmark">
      <img src={logo} alt="" width="32" height="32" />
      {name}
    </span>
  );
}

export function SectionLabel({
  number,
  label,
  end,
}: {
  number?: string;
  label: ReactNode;
  end?: ReactNode;
}) {
  return (
    <div className="sj-section-label">
      {number && <span>{number}</span>}
      {label}
      <i aria-hidden="true" />
      {end}
    </div>
  );
}

export function Tag({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "outline";
}) {
  return <span className={"sj-tag sj-tag--" + tone}>{children}</span>;
}

export interface StoryProps {
  href: string;
  title: string;
  description?: string;
  image?: ReactNode;
  eyebrow?: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
  variant?: "feature" | "card" | "row" | "compact";
  heading?: "h1" | "h2" | "h3";
}

/** Use one link per story. Actions stay outside the link for keyboard navigation. */
export function Story({
  href,
  title,
  description,
  image,
  eyebrow,
  meta,
  action,
  variant = "row",
  heading: Heading = "h2",
}: StoryProps) {
  return (
    <article className={"sj-story sj-story--" + variant}>
      <div className="sj-story__content">
        {image && <div className="sj-story__image">{image}</div>}
        <div className="sj-story__body">
          {eyebrow && <div className="sj-story__eyebrow">{eyebrow}</div>}
          <Heading>
            <a href={href} className="sj-story__link">
              {title}
            </a>
          </Heading>
          {description && <p>{description}</p>}
          {meta && <div className="sj-story__meta">{meta}</div>}
        </div>
      </div>
      {action && <div className="sj-story__action">{action}</div>}
    </article>
  );
}

export interface ReadingHeaderProps extends Omit<
  ComponentPropsWithoutRef<"header">,
  "title" | "children"
> {
  title: string;
  description?: string;
  eyebrow?: ReactNode;
  byline?: ReactNode;
}

export function ReadingHeader({
  title,
  description,
  eyebrow,
  byline,
  className,
  ...props
}: ReadingHeaderProps) {
  return (
    <header className={cx("sj-reading-header", className)} {...props}>
      {eyebrow && <div className="sj-reading-header__eyebrow">{eyebrow}</div>}
      <h1>{title}</h1>
      {description && description !== title && <p>{description}</p>}
      {byline && <div className="sj-reading-header__byline">{byline}</div>}
    </header>
  );
}

export function Prose({
  className,
  ...props
}: ComponentPropsWithoutRef<"div">) {
  return <div className={cx("sj-prose", className)} {...props} />;
}

export function ReadingProgress({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return (
    <progress
      className="sj-reading-progress"
      max="100"
      value={Math.max(0, Math.min(100, value))}
      aria-label={label}
    />
  );
}
