import fs from "node:fs";
import path from "node:path";
import { readNativeArticles } from "./native-article-export";
import { seojingPalette } from "@app/design-system/tokens";
import PptxGenJS from "pptxgenjs";
import {
  buildPresentationExportManifest,
  type PresentationExportManifest,
  type PresentationExportScene,
} from "../src/shared/presentation/presentation-export";

const OUTPUT_DIR = path.resolve(
  import.meta.dirname,
  "../.local/presentation-artifacts",
);

interface CliOptions {
  input: string | null;
  slug: string | null;
  outDir: string;
  pptx: boolean;
  json: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    input: null,
    slug: null,
    outDir: OUTPUT_DIR,
    pptx: true,
    json: true,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--") continue;
    if (arg === "--input") {
      options.input = path.resolve(readOptionValue(argv, index, "--input"));
      index += 1;
    } else if (arg === "--slug") {
      options.slug = readOptionValue(argv, index, "--slug");
      index += 1;
    } else if (arg === "--out-dir") {
      options.outDir = path.resolve(readOptionValue(argv, index, "--out-dir"));
      index += 1;
    } else if (arg === "--json-only") {
      options.pptx = false;
      options.json = true;
    } else if (arg === "--pptx-only") {
      options.pptx = true;
      options.json = false;
    } else throw new Error("알 수 없는 옵션 " + arg);
  }

  return options;
}

function readOptionValue(
  argv: string[],
  index: number,
  option: string,
): string {
  const value = argv[index + 1];
  if (!value || value.startsWith("--")) {
    throw new Error(`${option} 옵션에는 값이 필요합니다.`);
  }

  return value;
}

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeJson(filePath: string, value: unknown) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(
    `${filePath}.tmp`,
    `${JSON.stringify(value, null, 2)}\n`,
    "utf-8",
  );
  fs.renameSync(`${filePath}.tmp`, filePath);
}

function sanitizePptxText(value: string): string {
  return value
    .replace(/[\t\r]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function addSceneSlide(
  pptx: PptxGenJS,
  scene: PresentationExportScene,
  totalSlides: number,
  canonicalUrl: string,
) {
  const slide = pptx.addSlide();
  const isTitle = scene.kind === "title" || scene.order === 1;
  const { page, ink, body, highlight, inkMuted, primary, paperLight, code } =
    seojingPalette;
  const fgColor = (isTitle ? page : ink).slice(1);
  const accentColor = (isTitle ? highlight : primary).slice(1);
  const muted = (isTitle ? paperLight : inkMuted).slice(1);
  const fontFace = "Apple SD Gothic Neo";
  const snippet = scene.pptx.code;
  slide.background = { color: (isTitle ? ink : page).slice(1) };
  slide.addText(
    isTitle
      ? "SEO Jing   /   개발 기록"
      : "SEO Jing   /   " + scene.order.toString().padStart(2, "0"),
    {
      x: 0.6,
      y: 0.34,
      w: 8.8,
      h: 0.25,
      fontFace,
      fontSize: 10,
      bold: true,
      margin: 0,
      color: accentColor,
    },
  );
  slide.addText(scene.title, {
    x: 0.6,
    y: isTitle ? 0.94 : 0.75,
    w: 8.8,
    h: isTitle ? 1.55 : 1.05,
    fontFace,
    fontSize: isTitle ? 29 : 23,
    color: fgColor,
    bold: true,
    margin: 0,
    fit: "shrink",
    valign: "middle",
  });
  if (scene.summary)
    slide.addText(scene.summary, {
      x: 0.6,
      y: isTitle ? 2.65 : 1.85,
      w: 8.75,
      h: isTitle ? 1.45 : 0.88,
      fontFace,
      fontSize: isTitle ? 16 : 13,
      margin: 0,
      fit: "shrink",
      valign: "top",
      color: isTitle ? muted : body.slice(1),
    });
  if (!isTitle && snippet) {
    const lines = snippet.replace(/\t/g, "  ").split("\n");
    const excerpt = lines.slice(0, 7).map((line) => {
      // Allow space for CJK glyphs in a line of monospace source.
      let units = 0;
      let result = "";
      for (const char of line) {
        units += char.codePointAt(0)! > 255 ? 2 : 1;
        if (units > 94) return result + "…";
        result += char;
      }
      return result;
    });
    if (lines.length > 7) excerpt.push("…");
    slide.addText(excerpt.join("\n"), {
      x: 0.6,
      y: 2.83,
      w: 8.8,
      h: 1.92,
      fontFace: "Menlo",
      fontSize: 10,
      margin: [6, 12, 6, 12],
      fit: "shrink",
      valign: "middle",
      fill: { color: code.slice(1) },
      color: page.slice(1),
    });
  } else if (!isTitle && scene.bullets.length) {
    slide.addText(scene.bullets.map((bullet) => "•  " + bullet).join("\n"), {
      x: 0.6,
      y: scene.summary ? 2.75 : 2,
      w: 8.8,
      h: scene.summary ? 2 : 2.75,
      fontFace,
      fontSize: 13,
      margin: [6, 12, 6, 12],
      fit: "shrink",
      valign: "middle",
      paraSpaceAfter: 4,
      fill: { color: paperLight.slice(1) },
      color: fgColor,
    });
  }
  slide.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 5.07,
    w: 0.36,
    h: 0.045,
    fill: { color: accentColor },
    line: { color: accentColor },
  });
  slide.addText(scene.order + " / " + totalSlides, {
    x: 1.1,
    y: 4.94,
    w: 3,
    h: 0.3,
    fontFace,
    fontSize: 9,
    color: muted,
    margin: 0,
  });
  const url =
    canonicalUrl +
    (scene.sourceHeadingId
      ? "#" + encodeURIComponent(scene.sourceHeadingId)
      : "");
  slide.addText("seojing.com  ↗", {
    x: 6.4,
    y: 4.94,
    w: 3,
    h: 0.3,
    fontFace,
    fontSize: 10,
    align: "right",
    margin: 0,
    color: muted,
    hyperlink: { url },
  });

  slide.addNotes(sanitizePptxText(scene.pptx.notes + "\n\n" + url));
}

async function writePptx(
  manifest: PresentationExportManifest,
  filePath: string,
) {
  const PptxCtor = ((PptxGenJS as unknown as { default?: typeof PptxGenJS })
    .default ?? PptxGenJS) as typeof PptxGenJS;
  const pptx = new PptxCtor();
  pptx.layout = "LAYOUT_16x9";
  pptx.author = "SEOJing";
  pptx.subject = "SEOJing 기술 블로그";
  pptx.title = manifest.title;
  pptx.company = "SEOJing";
  pptx.theme = {
    headFontFace: "Apple SD Gothic Neo",
    bodyFontFace: "Apple SD Gothic Neo",
  };

  for (const scene of manifest.scenes) {
    addSceneSlide(pptx, scene, manifest.scenes.length, manifest.canonicalUrl);
  }

  ensureDir(path.dirname(filePath));
  await pptx.writeFile({ fileName: filePath });
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (!options.slug || !options.input) {
    console.error(
      "사용법: pnpm --filter @app/web run export:presentation -- --input <articles.json> --slug <slug> [--out-dir <dir>] [--json-only|--pptx-only]",
    );
    process.exit(1);
  }

  const article = readNativeArticles(options.input).find(
    (item) => item.slug === options.slug,
  );
  if (!article)
    throw new Error("내보낸 문서에서 글을 찾을 수 없습니다. " + options.slug);
  const manifest = buildPresentationExportManifest(article);
  const outDir = path.resolve(
    options.outDir,
    ...article.slug.split("/").map(encodeURIComponent),
  );
  const manifestPath = path.join(outDir, "manifest.json");
  const pptxPath = path.join(outDir, manifest.pptx.fileName);

  if (options.json) writeJson(manifestPath, manifest);
  if (options.pptx) await writePptx(manifest, pptxPath);

  console.log(
    `presentation export 완료: ${manifest.slug} · scenes ${manifest.scenes.length}`,
  );
  if (options.json) console.log(`manifest: ${manifestPath}`);
  if (options.pptx) console.log(`pptx: ${pptxPath}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
