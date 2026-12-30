import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  NativeDocumentEditor,
  canonicalizeArticleDocument,
} from "./NativeDocumentEditor";
import { emptyArticleDocument } from "./editor-document";

afterEach(() => vi.unstubAllGlobals());

describe("JSON editor persistence boundary", () => {
  it("keeps supported rich formatting while dropping pasted unsafe marks and filling image alt text", () => {
    const document = canonicalizeArticleDocument({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "underlined",
              marks: [{ type: "underline" }],
            },
            {
              type: "text",
              text: "styled",
              marks: [
                {
                  type: "textStyle",
                  attrs: {
                    color: "#123456",
                    fontSize: "18px",
                    fontFamily: "Arial",
                    lineHeight: "2",
                    backgroundColor: "red",
                  },
                },
              ],
            },
            {
              type: "text",
              text: "unsafe",
              marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
            },
            {
              type: "text",
              text: "mail",
              marks: [
                {
                  type: "link",
                  attrs: { href: "mailto:hello@example.com", target: "_blank" },
                },
              ],
            },
          ],
        },
        {
          type: "image",
          attrs: { src: "/image.png", alt: null, title: "paste title" },
        },
      ],
    });

    expect(document.content[0]?.content).toEqual([
      { type: "text", text: "underlined", marks: [{ type: "underline" }] },
      {
        type: "text",
        text: "styled",
        marks: [
          { type: "textStyle", attrs: { color: "#123456", fontSize: "18px" } },
        ],
      },
      { type: "text", text: "unsafe" },
      {
        type: "text",
        text: "mail",
        marks: [{ type: "link", attrs: { href: "mailto:hello@example.com" } }],
      },
    ]);
    expect(document.content[1]).toEqual({
      type: "image",
      attrs: { src: "/image.png", alt: "" },
    });
  });

  it("normalizes pasted table attributes and accepts only supported style and link values", () => {
    const document = canonicalizeArticleDocument({
      type: "doc",
      content: [
        {
          type: "tableCell",
          attrs: { colwidth: [80], align: "right", empty: null },
          content: [
            {
              type: "text",
              text: "safe",
              marks: [
                { type: "bold", attrs: { pasted: true } },
                { type: "unknown" },
                { type: "textStyle", attrs: { color: "rgb(12, 34, 56)" } },
                { type: "textStyle", attrs: { fontFamily: "serif" } },
                { type: "textStyle", attrs: { color: "url(bad)" } },
                { type: "link", attrs: { href: "/safe/path" } },
              ],
            },
          ],
        },
      ],
    });
    expect(document.content[0]?.attrs).toEqual({ align: "right" });
    expect(document.content[0]?.content?.[0]?.marks).toEqual([
      { type: "bold" },
      { type: "textStyle", attrs: { color: "rgb(12, 34, 56)" } },
      { type: "textStyle", attrs: { fontFamily: "serif" } },
      { type: "link", attrs: { href: "/safe/path" } },
    ]);
  });

  it("inserts and edits a quiz as structured document data", async () => {
    const onChange = vi.fn();
    render(
      <NativeDocumentEditor value={emptyArticleDocument} onChange={onChange} />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "퀴즈" }));
    expect(await screen.findByLabelText("퀴즈 제목")).toHaveValue("확인 문제");
    fireEvent.change(screen.getByLabelText("문항 1 질문"), {
      target: { value: "첫 질문" },
    });
    await waitFor(() =>
      expect(
        onChange.mock.lastCall?.[0].content[0]?.attrs?.items[0]?.question,
      ).toBe("첫 질문"),
    );
    fireEvent.change(screen.getByLabelText("문항 1 유형"), {
      target: { value: "multiple" },
    });
    await waitFor(() =>
      expect(
        onChange.mock.lastCall?.[0].content[0]?.attrs?.items[0]?.mode,
      ).toBe("multiple"),
    );
    fireEvent.change(await screen.findByLabelText("문항 1 선택지"), {
      target: { value: "첫째\n둘째" },
    });
    await waitFor(() =>
      expect(
        onChange.mock.lastCall?.[0].content[0]?.attrs?.items[0]?.choices,
      ).toEqual(["첫째", "둘째"]),
    );
    fireEvent.change(await screen.findByLabelText("문항 1 정답"), {
      target: { value: "1" },
    });
    await waitFor(() =>
      expect(
        onChange.mock.lastCall?.[0].content[0]?.attrs?.items[0]?.answer,
      ).toBe(1),
    );
    fireEvent.click(screen.getByRole("button", { name: "문항 추가" }));
    expect(await screen.findByLabelText("문항 2 질문")).toBeVisible();
    fireEvent.click(
      screen.getAllByRole("button", { name: "문항 삭제" }).at(-1)!,
    );
    await waitFor(() =>
      expect(screen.queryByLabelText("문항 2 질문")).not.toBeInTheDocument(),
    );
    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.lastCall?.[0].content).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "quiz",
          attrs: expect.objectContaining({
            items: [
              expect.objectContaining({ question: "첫 질문", answer: 1 }),
            ],
          }),
        }),
      ]),
    );
  });

  it("keeps rich controls disabled in read-only mode", async () => {
    render(
      <NativeDocumentEditor
        value={emptyArticleDocument}
        onChange={vi.fn()}
        disabled
      />,
    );
    for (const name of [
      "굵게",
      "밑줄",
      "링크",
      "이미지",
      "표",
      "메모",
      "퀴즈",
    ]) {
      expect(await screen.findByRole("button", { name })).toBeDisabled();
    }
  });

  it("inserts images with alternative text and ignores unsafe image URLs", async () => {
    const onChange = vi.fn();
    render(
      <NativeDocumentEditor value={emptyArticleDocument} onChange={onChange} />,
    );
    const imageButton = await screen.findByRole("button", { name: "이미지" });

    const initialChanges = onChange.mock.calls.length;
    fireEvent.click(imageButton);
    const field = screen.getByLabelText("이미지 주소");
    fireEvent.change(field, { target: { value: "javascript:alert(1)" } });
    fireEvent.click(screen.getByRole("button", { name: "적용" }));
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(onChange).toHaveBeenCalledTimes(initialChanges);
    fireEvent.change(field, { target: { value: "/images/article.png" } });
    fireEvent.change(screen.getByLabelText("대체 텍스트"), {
      target: { value: "Article diagram" },
    });
    fireEvent.click(screen.getByRole("button", { name: "적용" }));
    await waitFor(() =>
      expect(onChange.mock.lastCall?.[0].content).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            type: "image",
            attrs: expect.objectContaining({
              src: "/images/article.png",
              alt: "Article diagram",
            }),
          }),
        ]),
      ),
    );
  });

  it("does not generate edits when the document is opened or locked", async () => {
    const onChange = vi.fn();
    const document = {
      type: "doc" as const,
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "제목 글자" }],
        },
      ],
    };
    const { rerender } = render(
      <NativeDocumentEditor value={document} onChange={onChange} />,
    );
    expect(await screen.findByText("제목 글자")).toBeVisible();
    rerender(
      <NativeDocumentEditor value={document} onChange={onChange} disabled />,
    );
    expect(onChange).not.toHaveBeenCalled();
  });

  it("restores the original saved reference on undo, even when Tiptap supplies defaults", async () => {
    const onChange = vi.fn();
    const value = {
      type: "doc" as const,
      content: [
        { type: "paragraph" },
        { type: "image", attrs: { src: "/image.png", alt: "이미지" } },
      ],
    };
    render(<NativeDocumentEditor value={value} onChange={onChange} />);
    fireEvent.click(await screen.findByRole("button", { name: "제목" }));
    expect(onChange.mock.lastCall?.[0]).not.toBe(value);
    fireEvent.click(screen.getByRole("button", { name: "실행 취소" }));
    expect(onChange.mock.lastCall?.[0]).toBe(value);
  });

  it("inserts a link with explicit display text at an empty caret", async () => {
    const onChange = vi.fn();
    render(
      <NativeDocumentEditor value={emptyArticleDocument} onChange={onChange} />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "링크" }));
    fireEvent.change(screen.getByLabelText("링크 주소"), {
      target: { value: "/blog" },
    });
    fireEvent.change(screen.getByLabelText("표시할 글자"), {
      target: { value: "글 목록" },
    });
    fireEvent.click(screen.getByRole("button", { name: "적용" }));
    expect(await screen.findByText("글 목록")).toHaveAttribute("href", "/blog");
    expect(onChange.mock.lastCall?.[0].content[0]?.content[0]).toMatchObject({
      type: "text",
      text: "글 목록",
      marks: [{ type: "link", attrs: { href: "/blog" } }],
    });
  });

  it("enables table operations only inside a selected cell", async () => {
    const onChange = vi.fn();
    render(
      <NativeDocumentEditor value={emptyArticleDocument} onChange={onChange} />,
    );

    const rowButton = await screen.findByRole("button", { name: "행 추가" });
    const columnButton = screen.getByRole("button", { name: "열 추가" });
    expect(rowButton).toBeDisabled();
    expect(columnButton).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "표" }));
    expect(await screen.findByRole("table")).toBeVisible();
    expect(rowButton).toBeEnabled();
    expect(columnButton).toBeEnabled();
    fireEvent.click(rowButton);
    fireEvent.click(columnButton);
    expect(screen.getAllByRole("row")).toHaveLength(4);
    expect(screen.getAllByRole("columnheader")).toHaveLength(4);
    await waitFor(() =>
      expect(onChange.mock.lastCall?.[0].content[0]?.type).toBe("table"),
    );
  });
});
