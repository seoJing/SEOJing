"use client";

import { useEffect, useRef } from "react";
import {
  Extension,
  Node,
  mergeAttributes,
  type Editor,
  type JSONContent,
} from "@tiptap/core";
import { Image } from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import { TextStyleKit } from "@tiptap/extension-text-style";
import {
  EditorContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditor,
  type NodeViewProps,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

import { type ArticleDocument } from "./editor-document";

import { Button, Input, Select, Textarea } from "@app/design-system";
import { isLinkAddress } from "./document-fields";
import { RichTextToolbar } from "./RichTextToolbar";

type QuizItem = {
  question: string;
  mode: "multiple" | "description" | "essay";
  answer: string | number;
  choices?: string[];
  explanation?: string;
};

function QuizView({ node, updateAttributes, selected, editor }: NodeViewProps) {
  const items = (node.attrs.items ?? []) as QuizItem[];
  const changeItem = (index: number, patch: Partial<QuizItem>) =>
    updateAttributes({
      items: items.map((item, position) =>
        position === index ? { ...item, ...patch } : item,
      ),
    });
  return (
    <NodeViewWrapper className="ops-quiz" data-selected={selected}>
      <fieldset disabled={!editor.isEditable}>
        <Input
          label="퀴즈 제목"
          value={String(node.attrs.title ?? "")}
          onChange={(event) => updateAttributes({ title: event.target.value })}
        />

        {items.map((item, index) => (
          <div key={index} className="ops-quiz__item">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-xs">문항 {index + 1}</strong>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={items.length === 1}
                onClick={() =>
                  updateAttributes({
                    items: items.filter((_, position) => position !== index),
                  })
                }
              >
                문항 삭제
              </Button>
            </div>
            <Input
              label={`문항 ${index + 1} 질문`}
              value={item.question}
              onChange={(event) =>
                changeItem(index, { question: event.target.value })
              }
              placeholder="질문"
            />
            <Select
              label={`문항 ${index + 1} 유형`}
              value={item.mode}
              onChange={(event) =>
                changeItem(index, {
                  mode: event.target.value as QuizItem["mode"],
                  choices:
                    event.target.value === "multiple"
                      ? item.choices?.length
                        ? item.choices
                        : ["선택지 1", "선택지 2"]
                      : undefined,
                })
              }
            >
              <option value="description">단답형</option>
              <option value="multiple">객관식</option>
              <option value="essay">서술형</option>
            </Select>
            {item.mode === "multiple" ? (
              <Textarea
                label={`문항 ${index + 1} 선택지`}
                value={(item.choices ?? []).join("\n")}
                onChange={(event) =>
                  changeItem(index, { choices: event.target.value.split("\n") })
                }
                rows={3}
                placeholder="선택지 한 줄에 하나씩"
              />
            ) : null}
            {item.mode === "multiple" ? (
              <Select
                label={`문항 ${index + 1} 정답`}
                value={String(
                  typeof item.answer === "number"
                    ? item.answer
                    : Math.max(0, (item.choices ?? []).indexOf(item.answer)),
                )}
                onChange={(event) =>
                  changeItem(index, { answer: Number(event.target.value) })
                }
              >
                {(item.choices ?? []).map((choice, position) => (
                  <option key={position} value={position}>
                    {position + 1}. {choice}
                  </option>
                ))}
              </Select>
            ) : (
              <Input
                label={`문항 ${index + 1} 정답`}
                value={String(item.answer)}
                onChange={(event) =>
                  changeItem(index, { answer: event.target.value })
                }
                placeholder="정답"
              />
            )}
            <Input
              label={`문항 ${index + 1} 해설`}
              value={item.explanation ?? ""}
              onChange={(event) =>
                changeItem(index, { explanation: event.target.value })
              }
              placeholder="해설 (선택)"
            />
          </div>
        ))}
        <Button
          type="button"
          className="mt-3"
          variant="outline"
          size="sm"
          onClick={() =>
            updateAttributes({
              items: [
                ...items,
                { question: "새 질문", mode: "description", answer: "" },
              ],
            })
          }
        >
          문항 추가
        </Button>
      </fieldset>
    </NodeViewWrapper>
  );
}

const Quiz = Node.create({
  name: "quiz",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      title: { default: "확인 문제" },
      items: {
        default: [{ question: "질문", mode: "description", answer: "정답" }],
      },
    };
  },
  parseHTML() {
    return [{ tag: "section[data-article-quiz]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "section",
      mergeAttributes(HTMLAttributes, { "data-article-quiz": "" }),
    ];
  },
  addNodeView() {
    return ReactNodeViewRenderer(QuizView);
  },
});

const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return { tone: { default: "note" }, title: { default: "메모" } };
  },
  parseHTML() {
    return [{ tag: "aside[data-article-callout]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "aside",
      mergeAttributes(HTMLAttributes, {
        "data-article-callout": "",
        "data-callout-tone": HTMLAttributes.tone,
      }),
      0,
    ];
  },
});

const ArticleImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      caption: { default: "" },
      size: { default: "md" },
    };
  },
});

const TableAlignment = Extension.create({
  name: "articleTableAlignment",
  addGlobalAttributes() {
    return [
      {
        types: ["tableCell", "tableHeader"],
        attributes: {
          align: {
            default: null,
            parseHTML: (element: HTMLElement) =>
              element.style.textAlign || null,
            renderHTML: (attrs: Record<string, unknown>) =>
              attrs.align ? { style: `text-align:${attrs.align}` } : {},
          },
        },
      },
    ];
  },
});

export function canonicalizeArticleDocument(
  value: JSONContent,
): ArticleDocument {
  const visit = (node: JSONContent): JSONContent => {
    const attrs = { ...(node.attrs ?? {}) };
    for (const [key, entry] of Object.entries(attrs)) {
      if (entry === null || entry === undefined) delete attrs[key];
    }
    if (node.type === "image") {
      delete attrs.title;
      attrs.alt = typeof attrs.alt === "string" ? attrs.alt : "";
    }
    if (node.type === "tableCell" || node.type === "tableHeader")
      delete attrs.colwidth;
    const marks = node.marks?.flatMap((mark) => {
      if (mark.type === "textStyle") {
        const allowed = Object.fromEntries(
          Object.entries(mark.attrs ?? {}).filter(
            ([key, entry]) =>
              typeof entry === "string" &&
              (key === "color"
                ? /^#[\da-f]{3,8}$|^rgb\([\d,\s]+\)$/i.test(entry)
                : key === "fontSize"
                  ? /^\d{1,2}px$/.test(entry)
                  : key === "fontFamily"
                    ? ["sans-serif", "serif", "monospace"].includes(entry)
                    : false),
          ),
        );
        return Object.keys(allowed).length
          ? [
              {
                type: "textStyle",
                attrs: allowed,
              },
            ]
          : [];
      }
      if (mark.type === "link")
        return isLinkAddress(mark.attrs?.href)
          ? [{ type: "link", attrs: { href: mark.attrs?.href } }]
          : [];
      return ["bold", "italic", "underline", "strike", "code"].includes(
        mark.type,
      )
        ? [{ type: mark.type }]
        : [];
    });
    return {
      type: node.type,
      ...(Object.keys(attrs).length ? { attrs } : {}),
      ...(node.text !== undefined ? { text: node.text } : {}),
      ...(marks?.length ? { marks } : {}),
      ...(node.content ? { content: node.content.map(visit) } : {}),
    };
  };
  return visit(value) as ArticleDocument;
}

export function NativeDocumentEditor({
  value,
  onChange,
  disabled = false,
}: {
  value: ArticleDocument;
  onChange: (document: ArticleDocument) => void;
  disabled?: boolean;
}) {
  // Tiptap adds defaults to imported nodes. Restoring its initial tree must
  // also restore the exact CMS document, including any omitted attributes.
  const original = useRef<{
    snapshot: Editor["state"]["doc"];
    source: ArticleDocument;
  } | null>(null);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      // A synthetic paragraph after a final image/table would survive undo.
      StarterKit.configure({
        link: { openOnClick: false },
        trailingNode: false,
      }),
      TextStyleKit,
      TableKit,
      TableAlignment,
      ArticleImage,
      Quiz,
      Callout,
    ],
    content: value,
    editable: !disabled,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-label": "본문 편집",
        "aria-multiline": "true",
        class: "sj-prose",
      },
      scrollMargin: { top: 154, bottom: 36, left: 0, right: 0 },
    },
    onUpdate: ({ editor: current }) => {
      const initial = original.current;
      onChange(
        initial && current.state.doc.eq(initial.snapshot)
          ? initial.source
          : canonicalizeArticleDocument(current.getJSON()),
      );
    },
  });
  useEffect(() => {
    if (editor)
      original.current ??= { snapshot: editor.state.doc, source: value };
  }, [editor, value]);
  useEffect(() => {
    // Opening a published document or switching to read-only must not produce a revision.
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);
  if (!editor) return <p role="status">편집기 불러오는 중…</p>;

  return (
    <section className="ops-native" aria-label="본문">
      <RichTextToolbar editor={editor} disabled={disabled} />
      <EditorContent editor={editor} className="ops-native__content" />
    </section>
  );
}
