import {
  headingId,
  headingLevel,
  textOf,
  type DocumentNode,
  type NativeArticle,
} from "./native-document";

export interface ArticleSection {
  id: string | null;
  level: number;
  title: string;
  paragraphs: string[];
  lines: string[];
  bullets: string[];
  image?: string;
  code?: string;
}

export function normalizeText(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

export function firstWords(text: string, limit: number) {
  const words = normalizeText(text).split(" ");
  return words.length <= limit
    ? words.join(" ")
    : words.slice(0, limit).join(" ") + " …";
}

function record(
  section: ArticleSection,
  kind: "paragraphs" | "bullets",
  text: string,
) {
  section[kind].push(text);
  section.lines.push(text);
}

function label(value: unknown) {
  return typeof value === "string" ? normalizeText(value) : "";
}

// Only actual structural nodes create a section. Literal #, HTML or brackets in
// prose and code remain data. Inline marks must not split a Korean word.
function append(node: DocumentNode, section: ArticleSection) {
  const attrs = node.attrs;
  switch (node.type) {
    case "codeBlock":
      section.code ??= textOf(node).trim();
      return;
    case "image": {
      const description = label(attrs?.caption) || label(attrs?.alt);
      section.image ??= description;
      if (description) record(section, "paragraphs", description);
      return;
    }
    case "listItem": {
      const item = normalizeText(
        (node.content ?? [])
          .filter((n) => n.type === "paragraph")
          .map(textOf)
          .join(" "),
      );
      if (item) record(section, "bullets", item);
      for (const child of node.content ?? [])
        if (child.type !== "paragraph") append(child, section);
      return;
    }
    case "quiz": {
      const items = attrs?.items;
      if (Array.isArray(items))
        for (const item of items) {
          const question = label(item?.question);
          if (question) record(section, "bullets", question);
        }
      return;
    }
    case "callout": {
      const title = label(attrs?.title);
      if (title) record(section, "paragraphs", title);
      break;
    }
    case "tableRow": {
      const cells = (node.content ?? [])
        .map((cell) => normalizeText(textOf(cell)))
        .filter(Boolean);
      if (cells.length) record(section, "bullets", cells.join(" · "));
      return;
    }
    case "paragraph":
    case "heading":
    case "text": {
      const text = normalizeText(textOf(node));
      if (text) record(section, "paragraphs", text);
      return;
    }
  }
  for (const child of node.content ?? []) append(child, section);
}

export function articleSections({
  title,
  document,
}: NativeArticle): ArticleSection[] {
  const current: ArticleSection = {
    id: null,
    level: 0,
    title,
    paragraphs: [],
    bullets: [],
    lines: [],
  };
  const result = [current];
  let section = current;
  for (const [index, node] of document.content.entries()) {
    if (node.type === "heading") {
      const level = headingLevel(node);
      const heading = normalizeText(textOf(node));
      if (
        !heading ||
        (index === 0 && level === 1 && heading === normalizeText(title))
      )
        continue;
      if (level <= 3) {
        section = {
          id: headingId(node, index),
          level,
          title: heading,
          paragraphs: [],
          bullets: [],
          lines: [],
        };
        result.push(section);
        continue;
      }
    }
    append(node, section);
  }
  return result;
}

export function narration(section: ArticleSection) {
  return section.lines.join(" ");
}

/** Keep the first and last sections, then space the other samples across the article. */
export function sampleSections<T>(parts: T[], count: number): T[] {
  if (parts.length <= count) return parts;
  if (count < 2) return parts.slice(0, Math.max(0, count));
  return Array.from(
    { length: count },
    (_, i) => parts[Math.round((i * (parts.length - 1)) / (count - 1))]!,
  );
}
