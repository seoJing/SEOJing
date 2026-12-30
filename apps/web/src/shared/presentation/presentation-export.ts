import {
  articleSections,
  firstWords,
  narration,
  normalizeText,
  type ArticleSection,
} from "../content/article-sections";
import type { NativeArticle } from "../content/native-document";
import {
  buildNativeTtsArticleManifest,
  type TtsArtifact,
} from "../tts/tts-artifacts";

export type PresentationExportVersion = 1;
export type PresentationSceneKind = "title" | "section" | "content";
export type PresentationPptxLayoutHint =
  | "title"
  | "section"
  | "code"
  | "image"
  | "bullets";

export interface PresentationTtsBridge {
  artifactId: string;
  kind: TtsArtifact["kind"];
  sectionId: string | null;
  transcriptPath: string;
  audioPath: string;
  status: TtsArtifact["status"];
}

export interface PresentationExportScene {
  id: string;
  order: number;
  kind: PresentationSceneKind;
  title: string;
  level: number;
  sourceHeadingId: string | null;
  summary: string;
  bullets: string[];
  speakerScript: string;
  tts: PresentationTtsBridge | null;
  pptx: {
    layoutHint: PresentationPptxLayoutHint;
    notes: string;
    code?: string;
  };
}

export interface PresentationExportManifest {
  version: PresentationExportVersion;
  slug: string;
  canonicalUrl: string;
  title: string;
  generatedAt: string;
  exportStrategy: "cms-document";
  ttsCacheKey: string;
  pptx: {
    fileName: string;
    slideCount: number;
    supported: true;
    limitations: string[];
  };
  scenes: PresentationExportScene[];
}

function bridge(
  artifact: TtsArtifact | undefined,
): PresentationTtsBridge | null {
  if (!artifact || artifact.status === "failed") return null;
  const { id, kind, sectionId, transcriptPath, audioPath, status } = artifact;
  return { artifactId: id, kind, sectionId, transcriptPath, audioPath, status };
}

function sceneFor(
  section: ArticleSection,
  index: number,
  artifact: TtsArtifact | undefined,
): PresentationExportScene {
  const { title, level, id, paragraphs, bullets, code, image } = section;
  const spoken = narration(section);
  const speakerScript = firstWords([title, spoken].join(" "), 95);
  const sentences = paragraphs.flatMap((text) =>
    text.split(/(?<=[.!?。！？])\s+/),
  );
  const summary = firstWords(sentences.shift() ?? "", 34);
  const layoutHint =
    index === 0
      ? "title"
      : code
        ? "code"
        : image !== undefined
          ? "image"
          : bullets.length
            ? "bullets"
            : "section";
  return {
    id: String(index + 1).padStart(2, "0") + "-" + (id ?? "title"),
    order: index + 1,
    kind: index === 0 ? "title" : "section",
    title,
    level,
    sourceHeadingId: id,
    summary,
    bullets: (bullets.length ? bullets : sentences)
      .filter((line) => line !== summary)
      .slice(0, 4)
      .map((line) => firstWords(line, 18)),
    speakerScript,
    tts: bridge(artifact),
    pptx: { layoutHint, notes: speakerScript, ...(code ? { code } : {}) },
  };
}

export function buildPresentationExportManifest(
  input: NativeArticle & { generatedAt?: string },
): PresentationExportManifest {
  const { slug, title } = input;
  const parts = articleSections(input);
  const manifest = buildNativeTtsArticleManifest(input, parts);
  const tracks = new Map(
    manifest.artifacts
      .filter((item) => item.kind !== "core-5m")
      .map((item) => [item.sectionId, item]),
  );
  const scenes = parts.map((part, index) =>
    sceneFor(part, index, tracks.get(part.id)),
  );
  return {
    version: 1,
    slug,
    title,
    canonicalUrl: manifest.canonicalUrl,
    generatedAt: manifest.generatedAt,
    exportStrategy: "cms-document",
    ttsCacheKey: manifest.cacheKey,
    pptx: {
      fileName:
        (slug
          .split("/")
          .map(slugify)
          .filter(Boolean)
          .join("__")
          .slice(0, 130) || "presentation") + ".pptx",
      slideCount: scenes.length,
      supported: true,
      limitations: [
        "문서의 제목과 1~3단계 소제목으로 정적 슬라이드를 구성합니다.",
        "이미지는 설명으로, 긴 코드는 앞부분으로 표시합니다. 원문 링크에서 전체 내용을 읽을 수 있습니다.",
        "발표자 노트와 음성 원고의 경로가 포함됩니다. 음성 합성은 별도로 실행합니다.",
      ],
    },
    scenes,
  };
}

function slugify(value: string): string {
  return normalizeText(value)
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
