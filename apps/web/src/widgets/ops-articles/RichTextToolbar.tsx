"use client";

import { Button, Dialog, Input } from "@app/design-system";
import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { useLayoutEffect, useRef, useState } from "react";

import { isLinkAddress, isMediaAddress } from "./document-fields";

type Insertion = "image" | "link";
type ToolProps = { editor: Editor; disabled: boolean };

function InsertDialog({
  editor,
  kind,
  dismiss,
}: {
  editor: Editor;
  kind: Insertion;
  dismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const image = kind === "image";
  const existing = editor.isActive(kind);
  const attrs = editor.getAttributes(kind);
  const showText = !image && !existing && editor.state.selection.empty;
  const [address, setAddress] = useState<string>(
    (image ? attrs.src : attrs.href) ?? "",
  );
  const [label, setLabel] = useState<string>(image ? (attrs.alt ?? "") : "");
  const [error, setError] = useState("");

  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  function apply() {
    const value = address.trim();
    if (!(image ? isMediaAddress(value) : isLinkAddress(value))) {
      setError(
        image
          ? "이미지 경로 또는 http, https 주소를 입력해 주세요."
          : "링크 경로, http, https, # 또는 mailto 주소를 입력해 주세요.",
      );
      return;
    }
    dialog.current?.close();
    const edit = editor.chain().focus();
    if (image) {
      const attributes = { src: value, alt: label.trim() };
      if (existing) edit.updateAttributes("image", attributes).run();
      else edit.setImage(attributes).run();
    } else if (showText) {
      edit
        .insertContent({
          type: "text",
          text: label.trim() || value,
          marks: [{ type: "link", attrs: { href: value } }],
        })
        .run();
    } else {
      if (existing && editor.state.selection.empty)
        edit.extendMarkRange("link");
      edit.setLink({ href: value }).run();
    }
    dismiss();
  }

  return (
    <Dialog
      ref={dialog}
      title={(image ? "이미지" : "링크") + (existing ? " 수정" : " 추가")}
      onCancel={dismiss}
    >
      <form
        className="ops-fields"
        onSubmit={(event) => {
          event.preventDefault();
          apply();
        }}
      >
        <Input
          label={image ? "이미지 주소" : "링크 주소"}
          value={address}
          placeholder={image ? "/images/diagram.webp" : "https://"}
          onChange={(event) => {
            setError("");
            setAddress(event.target.value);
          }}
          error={error}
        />
        {image || showText ? (
          <Input
            label={image ? "대체 텍스트" : "표시할 글자"}
            description={
              image
                ? "이미지의 핵심 내용을 설명해 주세요. 장식용은 비워 둡니다."
                : "비워 두면 링크 주소를 표시합니다."
            }
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
        ) : null}
        <div className="ops-native__actions">
          {!image && existing ? (
            <Button
              variant="ghost"
              onClick={() => {
                dialog.current?.close();
                editor
                  .chain()
                  .focus()
                  .extendMarkRange("link")
                  .unsetLink()
                  .run();
                dismiss();
              }}
            >
              링크 제거
            </Button>
          ) : null}
          <Button variant="outline" onClick={dismiss}>
            취소
          </Button>
          <Button variant="primary" type="submit">
            적용
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

const formats = [
  ["bold", "굵게", (e: Editor) => e.chain().focus().toggleBold().run()],
  ["italic", "기울임", (e: Editor) => e.chain().focus().toggleItalic().run()],
  [
    "underline",
    "밑줄",
    (e: Editor) => e.chain().focus().toggleUnderline().run(),
  ],
  [
    "heading",
    "제목",
    (e: Editor) => e.chain().focus().toggleHeading({ level: 2 }).run(),
  ],
  [
    "subheading",
    "소제목",
    (e: Editor) => e.chain().focus().toggleHeading({ level: 3 }).run(),
  ],
  [
    "bulletList",
    "목록",
    (e: Editor) => e.chain().focus().toggleBulletList().run(),
  ],
  [
    "orderedList",
    "번호 목록",
    (e: Editor) => e.chain().focus().toggleOrderedList().run(),
  ],
  [
    "blockquote",
    "인용",
    (e: Editor) => e.chain().focus().toggleBlockquote().run(),
  ],
  [
    "codeBlock",
    "코드",
    (e: Editor) => e.chain().focus().toggleCodeBlock().run(),
  ],
] as const;

export function RichTextToolbar({ editor, disabled }: ToolProps) {
  const [insertion, setInsertion] = useState<Insertion>();
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      active: formats.map(([name]) =>
        name === "heading" || name === "subheading"
          ? current.isActive("heading", { level: name === "heading" ? 2 : 3 })
          : current.isActive(name),
      ),
      table: current.isActive("table"),
      link: current.isActive("link"),
      undo: current.can().undo(),
      redo: current.can().redo(),
    }),
  });
  return (
    <>
      <div
        role="group"
        aria-label="본문 서식 도구"
        className="ops-native__tools"
      >
        {formats.map(([name, label, apply], index) => (
          <Button
            key={name}
            size="sm"
            variant={state.active[index] ? "primary" : "ghost"}
            disabled={disabled}
            aria-pressed={state.active[index]}
            onClick={() => apply(editor)}
          >
            {label}
          </Button>
        ))}
        {(["link", "image"] as const).map((kind) => (
          <Button
            key={kind}
            size="sm"
            variant={kind === "link" && state.link ? "primary" : "outline"}
            disabled={disabled}
            aria-haspopup="dialog"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              setInsertion(kind);
            }}
          >
            {kind === "link" ? "링크" : "이미지"}
          </Button>
        ))}
        <Button
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          }
        >
          표
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertContent({
                type: "callout",
                attrs: { tone: "note", title: "메모" },
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: "내용을 입력하세요" }],
                  },
                ],
              })
              .run()
          }
        >
          메모
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertContent({
                type: "quiz",
                attrs: {
                  title: "확인 문제",
                  items: [
                    { question: "질문", mode: "description", answer: "정답" },
                  ],
                },
              })
              .run()
          }
        >
          퀴즈
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={disabled || !state.table}
          onClick={() => editor.chain().focus().addRowAfter().run()}
        >
          행 추가
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={disabled || !state.table}
          onClick={() => editor.chain().focus().addColumnAfter().run()}
        >
          열 추가
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={disabled || !state.undo}
          onClick={() => editor.chain().focus().undo().run()}
        >
          실행 취소
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={disabled || !state.redo}
          onClick={() => editor.chain().focus().redo().run()}
        >
          다시 실행
        </Button>
      </div>
      {insertion && !disabled ? (
        <InsertDialog
          editor={editor}
          kind={insertion}
          dismiss={() => setInsertion(undefined)}
        />
      ) : null}
    </>
  );
}
