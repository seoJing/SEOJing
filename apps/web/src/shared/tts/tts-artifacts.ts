import { createHash } from "node:crypto";
import {
  articleSections,
  firstWords,
  narration,
  sampleSections,
  type ArticleSection,
} from "../content/article-sections";
import type { NativeArticle } from "../content/native-document";
import { blogUrl } from "@/shared/config/site";

export type TtsArtifactKind = "summary-2m" | "core-5m" | "section";
export type TtsArtifactStatus = "pending" | "ready" | "failed";

export interface TtsSection {
  id: string;
  title: string;
  level: number;
  text: string;
  order: number;
}

export interface TtsArtifact {
  id: string;
  kind: TtsArtifactKind;
  slug: string;
  canonicalUrl: string;
  sectionId: string | null;
  chunkId: string;
  title: string;
  locale: "ko-KR";
  targetDurationSeconds: number | null;
  text: string;
  audioPath: string;
  transcriptPath: string;
  status: TtsArtifactStatus;
  degradedReason: string | null;
}

export interface TtsArticleManifest {
  version: 1;
  slug: string;
  canonicalUrl: string;
  title: string;
  generatedAt: string;
  cacheKey: string;
  artifacts: TtsArtifact[];
  sections: TtsSection[];
}

const TWO_MINUTE_MAX_WORDS = 220;
const FIVE_MINUTE_MAX_WORDS = 600;
const SECTION_MAX_WORDS = 520;

// Sample across the article, prioritizing paragraph openings and a closing
// sentence. Within a section, play the excerpts in their original order.
function overview(parts: ArticleSection[], full: string, limit: number) {
  if (full.split(/\s+/).length <= limit) return full;
  const spoken = sampleSections(
    parts.filter((part) => part.lines.length > 0),
    Math.floor(limit / 24),
  );
  if (!spoken.length) return firstWords(full, limit - 1);
  const budget = Math.floor(limit / spoken.length);
  return spoken
    .map((part) => {
      const title = part.id
        ? firstWords(part.title, Math.floor(budget / 3))
        : "";
      const paragraphs = part.paragraphs.length ? part.paragraphs : part.lines;
      const starts: number[] = [];
      const sentences: string[] = [];
      for (const paragraph of paragraphs) {
        starts.push(sentences.length);
        sentences.push(...paragraph.split(/(?<=[.!?。！？])\s+/));
      }
      const space = budget - (title ? title.split(" ").length : 0);
      let remaining = space;
      const selected = new Set<number>();
      for (const index of [
        ...starts,
        sentences.length - 1,
        ...sentences.keys(),
      ]) {
        if (selected.has(index)) continue;
        const words = sentences[index]!.split(" ").length;
        if (words > remaining) continue;
        selected.add(index);
        remaining -= words;
      }
      const lines = sentences.filter((_, i) => selected.has(i));
      const heading =
        title && !/[.!?。！？]$/.test(title) ? title + "." : title;
      return [
        heading,
        lines.join(" ") ||
          firstWords(paragraphs.join(" "), Math.max(1, space - 1)),
      ]
        .filter(Boolean)
        .join(" ");
    })
    .join(" ");
}

export function buildNativeTtsArticleManifest(
  input: NativeArticle & { generatedAt?: string },
  parts: ArticleSection[] = articleSections(input),
): TtsArticleManifest {
  const { slug, title, generatedAt = new Date().toISOString() } = input;
  const canonicalUrl = blogUrl(slug.split("/"));
  const bodyText = parts
    .flatMap((part) => [part.id ? part.title : "", narration(part)])
    .filter(Boolean)
    .join(" ");
  const sections: TtsSection[] = [];
  for (const part of parts) {
    const text = narration(part);
    if (part.id && text)
      sections.push({
        id: part.id,
        title: part.title,
        level: part.level,
        text,
        order: sections.length + 1,
      });
  }
  const summary = overview(parts, bodyText, TWO_MINUTE_MAX_WORDS);
  const core = overview(parts, bodyText, FIVE_MINUTE_MAX_WORDS);
  const revision = createHash("sha256")
    .update(JSON.stringify([title, bodyText, sections, summary, core]))
    .digest("hex")
    .slice(0, 16);
  const cacheKey = "tts:v2:" + slug + ":" + revision;

  const artifacts: TtsArtifact[] = [
    createArtifact({
      slug,
      canonicalUrl,
      kind: "summary-2m",
      sectionId: null,
      orderKey: "summary-2m",
      title: `${title} — 2분 요약`,
      targetDurationSeconds: 120,
      text: summary,
    }),
    createArtifact({
      slug,
      canonicalUrl,
      kind: "core-5m",
      sectionId: null,
      orderKey: "core-5m",
      title: `${title} — 5분 핵심`,
      targetDurationSeconds: 300,
      text: core,
    }),
  ];

  for (const section of sections) {
    artifacts.push(
      createArtifact({
        slug,
        canonicalUrl,
        kind: "section",
        sectionId: section.id,
        orderKey: `section-${section.order.toString().padStart(3, "0")}`,
        title: `${title} — ${section.title}`,
        targetDurationSeconds: null,
        text: firstWords(section.text, SECTION_MAX_WORDS),
      }),
    );
  }

  return {
    version: 1,
    slug,
    canonicalUrl,
    title,
    generatedAt,
    cacheKey,
    artifacts,
    sections,
  };
}

function createArtifact(input: {
  slug: string;
  canonicalUrl: string;
  kind: TtsArtifactKind;
  sectionId: string | null;
  orderKey: string;
  title: string;
  targetDurationSeconds: number | null;
  text: string;
}): TtsArtifact {
  const safeSlug = input.slug
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const artifactId = `${safeSlug.replace(/\//g, "__")}__${input.orderKey}`;
  const basePath = `/tts-artifacts/${safeSlug}/${input.orderKey}`;
  return {
    id: artifactId,
    kind: input.kind,
    slug: input.slug,
    canonicalUrl: input.canonicalUrl,
    sectionId: input.sectionId,
    chunkId: input.sectionId ?? input.orderKey,
    title: input.title,
    locale: "ko-KR",
    targetDurationSeconds: input.targetDurationSeconds,
    text: input.text,
    audioPath: `${basePath}.mp3`,
    transcriptPath: `${basePath}.txt`,
    status: input.text ? "pending" : "failed",
    degradedReason: input.text ? null : "empty-source-text",
  };
}
