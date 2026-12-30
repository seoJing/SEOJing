import type { JSONContent } from "@tiptap/core";

export type ArticleDocument = JSONContent & {
  type: "doc";
  content: JSONContent[];
};

export const emptyArticleDocument: ArticleDocument = {
  type: "doc",
  content: [{ type: "paragraph" }],
};
