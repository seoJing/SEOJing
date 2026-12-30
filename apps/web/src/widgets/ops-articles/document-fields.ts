import type { ContentCover, ContentSummaryVideo } from "@app/utils";

interface ArticleFields {
  tags?: string[];
  cover?: ContentCover | null;
  summaryVideo?: ContentSummaryVideo | null;
  displayDate?: string | null;
  displayUpdatedAt?: string | null;
}

const calendar = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function inputDate(value?: string | null) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const instant = new Date(value);
  return Number.isFinite(instant.getTime()) ? calendar.format(instant) : "";
}

export function readDocumentFields(article?: ArticleFields) {
  const video = article?.summaryVideo;
  const cover = article?.cover;
  return {
    tags: article?.tags?.join(", ") ?? "",
    displayDate: inputDate(article?.displayDate),
    displayUpdatedAt: inputDate(article?.displayUpdatedAt),
    coverSrc: cover?.src ?? "",
    coverAlt: cover?.alt ?? "",
    coverCaption: cover?.caption ?? "",
    videoSrc: video?.src ?? "",
    videoTitle: video?.title ?? "",
    videoCaption: video?.caption ?? "",
    poster: video?.poster ?? "",
    subtitles: video?.subtitles ?? "",
  };
}

export type DocumentFields = ReturnType<typeof readDocumentFields>;

export function writeDocumentFields(
  fields: DocumentFields,
  previous?: ArticleFields,
) {
  const {
    tags,
    displayDate,
    displayUpdatedAt,
    coverSrc,
    coverAlt,
    coverCaption,
    videoSrc,
    videoTitle,
    videoCaption,
    poster,
    subtitles,
  } = fields;
  const empty = previous ? null : undefined;
  function preserveDate(date: string, original?: string | null) {
    return date && date === inputDate(original) ? original : date || empty;
  }
  return {
    tags: previous?.tags?.join(", ") === tags ? previous.tags : tagList(tags),
    displayDate: preserveDate(displayDate, previous?.displayDate),
    displayUpdatedAt: preserveDate(
      displayUpdatedAt,
      previous?.displayUpdatedAt,
    ),
    cover: coverSrc.trim()
      ? {
          src: coverSrc.trim(),
          alt: coverAlt.trim(),
          ...(coverCaption.trim() && { caption: coverCaption.trim() }),
          ...(previous?.cover?.src === coverSrc.trim() &&
            previous.cover.kind && { kind: previous.cover.kind }),
        }
      : empty,
    summaryVideo: videoSrc.trim()
      ? {
          src: videoSrc.trim(),
          title: videoTitle.trim(),
          ...(videoCaption.trim() && { caption: videoCaption.trim() }),
          ...(poster.trim() && { poster: poster.trim() }),
          ...(subtitles.trim() && { subtitles: subtitles.trim() }),
          ...(previous?.summaryVideo?.src === videoSrc.trim() &&
            previous.summaryVideo.provider && {
              provider: previous.summaryVideo.provider,
            }),
        }
      : empty,
  };
}

export function coverPrompt(title: string, description: string, tags: string) {
  return [
    "Create a single original editorial illustration for a Korean engineering article. Landscape 3:2, edge to edge.",
    "Choose one concrete visual metaphor for the technical problem. Use bold paper-cut silhouettes, warm ivory and deep navy ink on one vivid flat background, subtle risograph grain and generous negative space.",
    "No text, lettering, logos, watermarks, borders, charts or UI screenshots.",
    "Article title: " + title.trim(),
    description.trim() && "Context: " + description.trim().slice(0, 400),
    tags.trim() && "Topics: " + tags.trim(),
  ]
    .filter(Boolean)
    .join("\n");
}

function tagList(tags: string) {
  return [
    ...new Set(
      tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];
}

export function isMediaAddress(value: string) {
  return (
    /^(https?:\/\/[^\s\\]+|\/(?!\/)[^\s\\]*)$/i.test(value) &&
    URL.canParse(value, "https://seojing.com")
  );
}

export function isLinkAddress(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (isMediaAddress(value) ||
      /^(#[^\s]+|mailto:[^\s@]+@[^\s@]+\.[^\s@]+)$/i.test(value))
  );
}

type FieldErrors = Partial<Record<keyof DocumentFields, string>>;

export function documentErrors(fields: DocumentFields) {
  const errors: FieldErrors = {};
  if (tagList(fields.tags).length > 30)
    errors.tags = "태그는 최대 30개까지 넣을 수 있습니다.";
  for (const key of ["coverSrc", "videoSrc", "poster", "subtitles"] as const) {
    const value = fields[key].trim();
    if (!value || (!fields.videoSrc.trim() && key !== "coverSrc")) continue;
    if (!isMediaAddress(value)) {
      errors[key] =
        "공백 없이 /로 시작하는 경로나 http, https 주소를 입력해 주세요.";
    }
  }
  return errors;
}

// Only permit addresses that normalizeSlug in the CMS will preserve verbatim.
export function validDraftSlug(value: string) {
  return value
    .trim()
    .split("/")
    .every((segment) =>
      /^[a-zA-Z0-9가-힣_]+(?:-[a-zA-Z0-9가-힣_]+)*$/.test(segment),
    );
}
