"use client";

import { CopyButton, Input, Textarea } from "@app/design-system";
import { CoverPrint } from "@/features/blog/CoverPrint";
import { resolveCover } from "@/shared/content/article-metadata";
import {
  coverPrompt,
  documentErrors,
  type DocumentFields,
} from "./document-fields";
import type { ArticleDocument } from "./editor-document";
import { lazy, Suspense, useState } from "react";

const VideoStudio = import.meta.env.SSR
  ? null
  : lazy(async () => ({
      default: (await import("@/features/article-video/VideoStudio"))
        .VideoStudio,
    }));

export function DocumentMetadata({
  slug,
  title,
  description,
  document,
  fields,
  onChange,
  disabled,
}: {
  slug: string;
  title: string;
  description: string;
  document: ArticleDocument;
  fields: DocumentFields;
  onChange: (fields: DocumentFields) => void;
  disabled: boolean;
}) {
  const [showStudio, setShowStudio] = useState(false);
  const errors = documentErrors(fields);
  function field(name: keyof DocumentFields) {
    return {
      value: fields[name],
      error: errors[name],
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => {
        const value = event.target.value;
        onChange({ ...fields, [name]: value });
      },
      disabled,
    };
  }
  const localArt = resolveCover(slug.trim());
  const previewSrc = errors.coverSrc
    ? undefined
    : fields.coverSrc.trim() || localArt?.src;
  return (
    <div className="ops-fields">
      <div className="ops-fields__dates">
        <Input label="태그 (쉼표로 구분)" {...field("tags")} />
        <Input label="표시 날짜" type="date" {...field("displayDate")} />
        <Input
          label="수정 표시 날짜"
          type="date"
          {...field("displayUpdatedAt")}
        />
      </div>
      <details>
        <summary>대표 이미지{errors.coverSrc && " · 주소 확인"}</summary>
        <div className="ops-cover">
          <div className="ops-fields">
            <Input
              label="대표 이미지 URL"
              placeholder="/images/cover.png"
              {...field("coverSrc")}
            />
            <Input label="대표 이미지 설명" {...field("coverAlt")} />
            <Input label="대표 이미지 캡션" {...field("coverCaption")} />
            <p>
              주소를 비워 두면 준비된 일러스트나 글 주소로 만든 표지가
              적용됩니다. 목록에서는 사진이 없는 글을 텍스트로 보여 줍니다.
            </p>
            <CopyButton
              value={coverPrompt(title, description, fields.tags)}
              disabled={disabled || !title.trim()}
            >
              이미지 생성 프롬프트 복사
            </CopyButton>
            <p>
              제목과 소개, 태그만 포함합니다. 외부 모델로 자동 전송하지
              않습니다.
            </p>
          </div>
          {previewSrc ? (
            <figure>
              <img
                src={previewSrc}
                alt={
                  fields.coverSrc.trim() ? fields.coverAlt : localArt?.alt || ""
                }
                loading="lazy"
                referrerPolicy="no-referrer"
              />
              <figcaption>
                {fields.coverSrc.trim() ? "지정한 표지" : "기본 일러스트"}
              </figcaption>
            </figure>
          ) : (
            !errors.coverSrc && slug.trim() && <CoverPrint slug={slug.trim()} />
          )}
        </div>
      </details>
      <details
        onToggle={(e) => {
          if (e.currentTarget.open) setShowStudio(true);
        }}
      >
        <summary>
          요약 영상과 자막
          {(errors.videoSrc || errors.poster || errors.subtitles) &&
            " · 주소 확인"}
        </summary>
        <div className="ops-fields__video">
          <Input label="요약 영상 URL" {...field("videoSrc")} />
          <Input label="요약 영상 제목" {...field("videoTitle")} />
          <Input label="포스터 이미지 URL" {...field("poster")} />
          <Input
            label="한국어 자막 URL"
            placeholder="/captions.vtt"
            {...field("subtitles")}
          />
          <Textarea
            label="요약 영상 설명"
            rows={2}
            {...field("videoCaption")}
          />
          <p>
            영상 주소를 바꾼 뒤에는 포스터와 자막이 새 영상에 맞는지 확인해
            주세요. 브라우저용 자막은 WebVTT 형식을 지원합니다.
          </p>
        </div>
        {showStudio && VideoStudio && (
          <Suspense fallback={<p role="status">영상 편집기를 여는 중…</p>}>
            <VideoStudio
              title={title}
              description={description}
              slug={slug}
              document={document}
              disabled={disabled}
            />
          </Suspense>
        )}
      </details>
    </div>
  );
}
