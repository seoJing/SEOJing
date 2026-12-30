export interface DocumentNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocumentNode[];
  text?: string;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
}

export function documentNodes(document: unknown): DocumentNode[] | undefined {
  if (
    isRecord(document) &&
    document.type === "doc" &&
    Array.isArray(document.content)
  ) {
    return document.content.filter(
      (node): node is DocumentNode =>
        isRecord(node) && typeof node.type === "string",
    );
  }
}

export function headingLevel(node: DocumentNode): number {
  const level = Number(node.attrs?.level);
  // Keep the renderer's H6 fallback for malformed legacy data.
  return Number.isInteger(level) && level >= 1 && level <= 6 ? level : 6;
}

export function textOf(node: DocumentNode): string {
  if (node.type === "hardBreak") return "\n";
  return node.type === "text"
    ? (node.text ?? "")
    : (node.content ?? [])
        .map(textOf)
        .join(
          ["paragraph", "heading", "codeBlock"].includes(node.type) ? "" : "\n",
        );
}

export function headingId(node: DocumentNode, index: number): string {
  const slug =
    textOf(node)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9가-힣_-]+/g, "-")
      .replace(/-{2,}/g, "-")
      .replace(/^-|-$/g, "") || "section";
  return `${slug}-${index}`;
}

export interface NativeDocument {
  type: "doc";
  content: DocumentNode[];
}
export interface NativeArticle {
  slug: string;
  title: string;
  document: NativeDocument;
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

type OutlineLink = { id: string; text: string };
export type ArticleOutlineGroup = OutlineLink & { children: OutlineLink[] };

export function getArticleOutline(document: unknown): ArticleOutlineGroup[] {
  const headings = (documentNodes(document) ?? []).flatMap((node, index) => {
    if (node.type !== "heading") return [];
    const text = textOf(node).trim();
    return text
      ? [{ id: headingId(node, index), text, level: headingLevel(node) }]
      : [];
  });
  const topLevel = headings.some(({ level }) => level === 1) ? 1 : 2;
  const groups: ArticleOutlineGroup[] = [];
  let parent: ArticleOutlineGroup | undefined;
  for (const { level, id, text } of headings) {
    if (level === topLevel) {
      parent = { id, text, children: [] };
      groups.push(parent);
    } else if (level === topLevel + 1) {
      if (parent) parent.children.push({ id, text });
      else groups.push({ id, text, children: [] });
    }
  }
  return groups;
}

export function documentPlainText(document: unknown) {
  const fragments: string[] = [];
  function visit(node: DocumentNode) {
    if (
      node.type === "text" ||
      node.type === "paragraph" ||
      node.type === "heading" ||
      node.type === "codeBlock"
    ) {
      fragments.push(textOf(node));
      return;
    }
    const attrs = node.attrs;
    for (const label of [
      attrs?.question,
      attrs?.alt,
      attrs?.caption,
      attrs?.title,
    ]) {
      if (typeof label === "string") fragments.push(label);
    }
    if (node.type === "quiz" && Array.isArray(attrs?.items)) {
      for (const item of attrs.items)
        if (typeof item?.question === "string") fragments.push(item.question);
    }
    for (const child of node.content ?? []) visit(child);
  }
  for (const node of documentNodes(document) ?? []) visit(node);
  return fragments.join(" ").replace(/\s+/g, " ").trim();
}

/** Match the case-sensitive CMS article routes, including Korean segments. */
export function isArticleSlug(slug: string) {
  return /^[\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*$/u.test(slug);
}
