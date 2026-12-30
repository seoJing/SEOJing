import fs from "node:fs";
import {
  isArticleSlug,
  type DocumentNode,
  type NativeDocument,
  type NativeArticle,
} from "../src/shared/content/native-document";

export function readNativeArticles(file: string) {
  const input: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
  return validateNativeArticleExport(input);
}

function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function validateNode(
  value: unknown,
  location: string,
  state: { count: number },
  depth = 0,
): DocumentNode {
  if (depth > 128) throw new Error("native DOCUMENT nesting is too deep");
  const node = object(value);
  if (!node || typeof node.type !== "string" || !node.type.trim())
    throw new Error(
      location + ": native DOCUMENT node requires a nonblank type",
    );
  state.count++;
  if (state.count > 100_000)
    throw new Error(
      "native DOCUMENT export exceeds the 100000-node safety limit",
    );
  if (node.text !== undefined && typeof node.text !== "string")
    throw new Error(location + ".text: expected string");
  if (node.attrs !== undefined && !object(node.attrs))
    throw new Error(location + ".attrs: expected object");
  if (node.content !== undefined && !Array.isArray(node.content))
    throw new Error(location + ".content: expected array");
  return {
    type: node.type,
    ...(node.text === undefined ? {} : { text: node.text as string }),
    ...(node.attrs === undefined
      ? {}
      : { attrs: node.attrs as Record<string, unknown> }),
    ...(node.content === undefined
      ? {}
      : {
          content: node.content.map((child, index) =>
            validateNode(
              child,
              location + ".content[" + index + "]",
              state,
              depth + 1,
            ),
          ),
        }),
  };
}

export function validateNativeArticleExport(input: unknown): NativeArticle[] {
  if (!Array.isArray(input) || input.length === 0)
    throw new Error("native DOCUMENT export must be a non-empty array");
  const slugs = new Set<string>();
  return input.map((value, index) => {
    const article = object(value);
    const location = "articles[" + index + "]";
    if (!article) throw new Error(location + ": expected object");
    if (typeof article.slug !== "string" || !article.slug.trim())
      throw new Error(location + ".slug: expected nonblank string");
    const slug = article.slug;
    if (!isArticleSlug(slug))
      throw new Error(location + ".slug: unsafe artifact path");
    // The output can be shared between case-sensitive and case-insensitive filesystems.
    const destination = slug.normalize("NFC").toLowerCase();
    if (slugs.has(destination))
      throw new Error(location + ".slug: duplicate artifact path");
    slugs.add(destination);
    if (typeof article.title !== "string" || !article.title.trim())
      throw new Error(location + ".title: expected nonblank string");
    if (article.status !== undefined && article.status !== "PUBLISHED")
      throw new Error(
        location + ".status: only PUBLISHED articles are accepted",
      );
    const body = object(article.body);
    const rawDocument = object(body?.document ?? article.document);
    if (
      !rawDocument ||
      rawDocument.type !== "doc" ||
      !Array.isArray(rawDocument.content) ||
      rawDocument.content.length === 0
    )
      throw new Error(location + ": native DOCUMENT body is required");
    const state = { count: 0 };
    const document: NativeDocument = {
      type: "doc",
      content: rawDocument.content.map((node, nodeIndex) =>
        validateNode(
          node,
          location + ".document.content[" + nodeIndex + "]",
          state,
        ),
      ),
    };
    return { slug, title: article.title, document };
  });
}
