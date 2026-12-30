// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { generateNativeTtsArtifacts } from "../../../scripts/generate-tts-artifacts";

const roots: string[] = [];
function temporaryDirectory(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "native-tts-test-"));
  roots.push(root);
  return root;
}

function article(slug = "native/post") {
  return {
    slug,
    title: "Native post",
    status: "PUBLISHED",
    body: {
      document: {
        type: "doc",
        content: [
          {
            type: "heading",
            attrs: { level: 2 },
            content: [{ type: "text", text: "Heading" }],
          },
          {
            type: "paragraph",
            content: [{ type: "text", text: "Native body." }],
          },
        ],
      },
    },
  };
}

afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});

describe("native DOCUMENT TTS generator", () => {
  it("generates deterministic manifests and transcripts without network access", () => {
    const root = temporaryDirectory();
    const inputPath = path.join(root, "articles.json");
    const outputDir = path.join(root, "output");
    fs.writeFileSync(inputPath, JSON.stringify([article()]));

    const entries = generateNativeTtsArtifacts({
      inputPath,
      outputDir,
      generatedAt: "2026-10-22T00:00:00.000Z",
    });

    expect(entries).toMatchObject([{ slug: "native/post", artifactCount: 3 }]);
    const manifest = JSON.parse(
      fs.readFileSync(
        path.join(outputDir, "native/post/manifest.json"),
        "utf8",
      ),
    ) as { generatedAt: string; artifacts: Array<{ text: string }> };
    expect(manifest.generatedAt).toBe("2026-10-22T00:00:00.000Z");
    expect(manifest.artifacts.map((item) => item.text)).toEqual([
      "Heading Native body.",
      "Heading Native body.",
      "Native body.",
    ]);
  });

  it("validates the complete input before touching existing artifacts", () => {
    const root = temporaryDirectory();
    const inputPath = path.join(root, "articles.json");
    const outputDir = path.join(root, "output");
    fs.mkdirSync(outputDir);
    const sentinel = path.join(outputDir, "existing.json");
    fs.writeFileSync(sentinel, "preserve me");
    fs.writeFileSync(
      inputPath,
      JSON.stringify([article("safe/post"), article("../escape")]),
    );

    expect(() => generateNativeTtsArtifacts({ inputPath, outputDir })).toThrow(
      "unsafe artifact path",
    );
    expect(fs.readFileSync(sentinel, "utf8")).toBe("preserve me");
    expect(fs.readdirSync(outputDir)).toEqual(["existing.json"]);
  });

  it("preserves unrelated files on a successful export and retains public path casing", () => {
    const root = temporaryDirectory();
    const inputPath = path.join(root, "articles.json");
    const outputDir = path.join(root, "output");
    fs.mkdirSync(outputDir);
    const sentinel = path.join(outputDir, "notes.md");
    fs.writeFileSync(sentinel, "사용자 메모");
    fs.writeFileSync(
      inputPath,
      JSON.stringify([article("SEOJing/기록"), article("seojing/other")]),
    );
    const rows = generateNativeTtsArtifacts({ inputPath, outputDir });
    expect(rows.map((row) => row.slug)).toContain("SEOJing/기록");
    expect(fs.readFileSync(sentinel, "utf8")).toBe("사용자 메모");
    expect(
      fs.existsSync(
        path.join(
          outputDir,
          "SEOJing",
          encodeURIComponent("기록"),
          "manifest.json",
        ),
      ),
    ).toBe(true);
  });
  it.each([
    [[{ ...article(), status: "DRAFT" }], "only PUBLISHED"],
    [[article("Post/A"), article("post/a")], "duplicate artifact path"],
    [[article("https://example.org")], "unsafe artifact path"],
    [[article("a/%2e%2e")], "unsafe artifact path"],
    [[article("a/")], "unsafe artifact path"],
    [[article("a//b")], "unsafe artifact path"],
    [
      [{ ...article(), body: { document: { type: "doc", content: [] } } }],
      "native DOCUMENT body is required",
    ],
  ] as const)("fails closed on invalid exports (%#)", (input, error) => {
    const root = temporaryDirectory();
    const inputPath = path.join(root, "articles.json");
    const outputDir = path.join(root, "output");
    fs.writeFileSync(inputPath, JSON.stringify(input));
    expect(() => generateNativeTtsArtifacts({ inputPath, outputDir })).toThrow(
      error,
    );
    expect(fs.existsSync(outputDir)).toBe(false);
  });
});
