"use client";

import { Button, Input, Select, Textarea } from "@app/design-system";
import type { ArticleBlock, BlockType } from "./ops-article-editor.utils";

const blockTypes: Array<{ type: BlockType; label: string }> = [
  { type: "PARAGRAPH", label: "본문" },
  { type: "HEADING", label: "제목" },
  { type: "CODE", label: "코드" },
  { type: "IMAGE", label: "이미지" },
  { type: "CALLOUT", label: "메모" },
  { type: "QUIZ", label: "퀴즈" },
];

export function BlockEditor({
  blocks,
  onChange,
  disabled,
}: {
  blocks: ArticleBlock[];
  onChange: (blocks: ArticleBlock[]) => void;
  disabled: boolean;
}) {
  function update(index: number, next: ArticleBlock) {
    onChange(
      blocks.map((block, blockIndex) => (blockIndex === index ? next : block)),
    );
  }
  function remove(index: number) {
    onChange(blocks.filter((_, blockIndex) => blockIndex !== index));
  }
  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const current = next[index];
    const destination = next[target];
    if (!current || !destination) return;
    next[index] = destination;
    next[target] = current;
    onChange(next);
  }
  return (
    <div className="mt-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">콘텐츠 블록</h3>
        <div className="flex flex-wrap gap-2">
          {blockTypes.map(({ type, label }) => (
            <Button
              size="sm"
              key={type}
              type="button"
              variant="outline"
              onClick={() => onChange([...blocks, defaultBlock(type)])}
              disabled={disabled}
            >
              + {label}
            </Button>
          ))}
        </div>
      </div>
      {blocks.map((block, index) => (
        <BlockCard
          block={block}
          disabled={disabled}
          index={index}
          key={block.id ?? `${block.type}-${index}`}
          onChange={(next) => update(index, next)}
          onMoveDown={() => move(index, 1)}
          onMoveUp={() => move(index, -1)}
          onRemove={() => remove(index)}
          canMoveDown={index < blocks.length - 1}
          canMoveUp={index > 0}
        />
      ))}
    </div>
  );
}

function BlockCard({
  block,
  index,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  disabled,
}: {
  block: ArticleBlock;
  index: number;
  onChange: (block: ArticleBlock) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  disabled: boolean;
}) {
  const content = block.content;
  const set = (key: string, value: string | number | string[]) =>
    onChange({ ...block, content: { ...content, [key]: value } });
  const switchType = (type: BlockType) =>
    onChange({ ...block, ...defaultBlock(type) });
  return (
    <article className="ops-fields ops-block">
      <div className="flex items-center justify-between gap-3">
        <span className="shrink-0 text-xs font-medium">블록 {index + 1}</span>
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            size="sm"
            type="button"
            variant="ghost"
            onClick={onMoveUp}
            disabled={disabled || !canMoveUp}
          >
            위로
          </Button>
          <Button
            size="sm"
            type="button"
            variant="ghost"
            onClick={onMoveDown}
            disabled={disabled || !canMoveDown}
          >
            아래로
          </Button>
          <Select
            aria-label={"블록 " + (index + 1) + " 형식"}
            value={block.type}
            onChange={(event) => switchType(event.target.value as BlockType)}
            disabled={disabled}
          >
            {blockTypes.map(({ type, label }) => (
              <option key={type} value={type}>
                {label}
              </option>
            ))}
          </Select>
          <Button
            size="sm"
            type="button"
            variant="danger"
            onClick={onRemove}
            disabled={disabled}
          >
            삭제
          </Button>
        </div>
      </div>
      {block.type === "PARAGRAPH" ? (
        <TextAreaField
          label="본문"
          value={stringValue(content.text)}
          onChange={(value) => set("text", value)}
          disabled={disabled}
        />
      ) : null}
      {block.type === "HEADING" ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-[7rem_1fr]">
          <Select
            label="레벨"
            value={numberValue(content.level, 2)}
            onChange={(event) => set("level", Number(event.target.value))}
            disabled={disabled}
          >
            {[1, 2, 3, 4].map((level) => (
              <option key={level} value={level}>
                H{level}
              </option>
            ))}
          </Select>
          <TextField
            label="제목"
            value={stringValue(content.text)}
            onChange={(value) => set("text", value)}
            disabled={disabled}
          />
        </div>
      ) : null}
      {block.type === "CODE" ? (
        <>
          <TextField
            label="언어"
            value={stringValue(content.language, "ts")}
            onChange={(value) => set("language", value)}
            disabled={disabled}
          />
          <TextAreaField
            label="코드"
            value={stringValue(content.code)}
            onChange={(value) => set("code", value)}
            disabled={disabled}
            mono
          />
        </>
      ) : null}
      {block.type === "IMAGE" ? (
        <>
          <TextField
            label="이미지 URL"
            value={stringValue(content.url)}
            onChange={(value) => set("url", value)}
            disabled={disabled}
          />
          <TextField
            label="대체 텍스트"
            value={stringValue(content.alt)}
            onChange={(value) => set("alt", value)}
            disabled={disabled}
          />
          <TextField
            label="캡션"
            value={stringValue(content.caption)}
            onChange={(value) => set("caption", value)}
            disabled={disabled}
          />
        </>
      ) : null}
      {block.type === "CALLOUT" ? (
        <>
          <TextField
            label="제목 (선택)"
            value={stringValue(content.title)}
            onChange={(value) => set("title", value)}
            disabled={disabled}
          />
          <TextAreaField
            label="메모"
            value={stringValue(content.text)}
            onChange={(value) => set("text", value)}
            disabled={disabled}
          />
        </>
      ) : null}
      {block.type === "QUIZ" ? (
        <>
          <TextAreaField
            label="질문"
            value={stringValue(content.question)}
            onChange={(value) => set("question", value)}
            disabled={disabled}
          />
          <TextAreaField
            label="선택지 (한 줄에 하나, 선택)"
            value={arrayValue(content.choices).join("\n")}
            onChange={(value) =>
              set(
                "choices",
                value
                  .split("\n")
                  .map((item) => item.trim())
                  .filter(Boolean),
              )
            }
            disabled={disabled}
          />
          <TextAreaField
            label="정답 또는 해설"
            value={stringValue(content.answer)}
            onChange={(value) => set("answer", value)}
            disabled={disabled}
          />
        </>
      ) : null}
    </article>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
};
function TextField({ onChange, ...field }: FieldProps) {
  return (
    <Input {...field} onChange={(event) => onChange(event.target.value)} />
  );
}
function TextAreaField({
  onChange,
  mono,
  ...field
}: FieldProps & { mono?: boolean; rows?: number }) {
  return (
    <Textarea
      {...field}
      className={mono ? "ops-mono" : undefined}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
function defaultBlock(type: BlockType): ArticleBlock {
  const content: Record<BlockType, Record<string, unknown>> = {
    PARAGRAPH: { text: "" },
    HEADING: { level: 2, text: "" },
    CODE: { language: "ts", code: "" },
    IMAGE: { url: "", alt: "", caption: "" },
    CALLOUT: { tone: "note", title: "", text: "" },
    QUIZ: { question: "", choices: [], answer: "", explanation: "" },
  };
  return { type, content: content[type] };
}
function stringValue(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}
function numberValue(value: unknown, fallback: number): number {
  return typeof value === "number" ? value : fallback;
}
function arrayValue(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}
