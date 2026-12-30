import { readNativeArticles } from "./native-article-export";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  buildNativeTtsArticleManifest,
  type TtsArticleManifest,
} from "../src/shared/tts/tts-artifacts";

const DEFAULT_OUTPUT_DIR = path.resolve(
  import.meta.dirname,
  "../.local/tts-artifacts",
);

interface TtsIndexEntry {
  slug: string;
  title: string;
  canonicalUrl: string;
  manifestPath: string;
  artifactCount: number;
  sectionCount: number;
  generatedAt: string;
}

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeJson(filePath: string, value: unknown) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(
    filePath + ".tmp",
    JSON.stringify(value, null, 2) + "\n",
    "utf8",
  );
  fs.renameSync(filePath + ".tmp", filePath);
}

function writeTranscript(filePath: string, text: string) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath + ".tmp", text + "\n", "utf8");
  fs.renameSync(filePath + ".tmp", filePath);
}

export function generateNativeTtsArtifacts(options: {
  inputPath: string;
  outputDir?: string;
  generatedAt?: string;
}): TtsIndexEntry[] {
  const articles = readNativeArticles(options.inputPath);
  const generatedAt = options.generatedAt ?? new Date().toISOString();
  if (Number.isNaN(Date.parse(generatedAt)))
    throw new Error("generatedAt must be an ISO-compatible timestamp");
  const manifests = articles
    .map((article) =>
      buildNativeTtsArticleManifest({ ...article, generatedAt }),
    )
    .sort((a, b) => a.slug.localeCompare(b.slug, "ko", { numeric: true }));
  const outputDir = path.resolve(options.outputDir ?? DEFAULT_OUTPUT_DIR);

  // No existing artifact is touched until the complete input and all manifests validate.
  const entries = manifests.map((manifest: TtsArticleManifest) => {
    const safeSlug = manifest.slug.split("/").map(encodeURIComponent).join("/");
    writeJson(path.join(outputDir, safeSlug, "manifest.json"), manifest);
    for (const artifact of manifest.artifacts) {
      const relativePath = artifact.transcriptPath.replace(
        /^\/tts-artifacts\//,
        "",
      );
      writeTranscript(path.join(outputDir, relativePath), artifact.text);
    }
    return {
      slug: manifest.slug,
      title: manifest.title,
      canonicalUrl: manifest.canonicalUrl,
      manifestPath: "/tts-artifacts/" + safeSlug + "/manifest.json",
      artifactCount: manifest.artifacts.length,
      sectionCount: manifest.sections.length,
      generatedAt,
    };
  });
  writeJson(path.join(outputDir, "index.json"), {
    version: 1,
    generatedAt,
    entries,
  });
  return entries;
}

function readArgs(argv: string[]) {
  argv = argv.filter((arg) => arg !== "--");
  const values = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (
      !key ||
      !["--input", "--output", "--generated-at"].includes(key) ||
      !value
    )
      throw new Error(
        "Usage: generate:tts --input native-articles.json [--output DIR] [--generated-at ISO]",
      );
    values.set(key, value);
  }
  const inputPath = values.get("--input");
  if (!inputPath)
    throw new Error(
      "Usage: generate:tts --input native-articles.json [--output DIR] [--generated-at ISO]",
    );
  return {
    inputPath: path.resolve(inputPath),
    outputDir: values.get("--output"),
    generatedAt: values.get("--generated-at"),
  };
}

function main() {
  const entries = generateNativeTtsArtifacts(readArgs(process.argv.slice(2)));
  console.log(
    "tts artifact manifest 생성 완료: 글 " +
      entries.length +
      "개, artifact " +
      entries.reduce((sum, entry) => sum + entry.artifactCount, 0) +
      "개",
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main();
