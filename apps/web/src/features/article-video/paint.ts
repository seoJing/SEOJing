import { seojingPalette as palette } from "@app/design-system/tokens";
import type { BriefScene } from "./brief";
import { drawText } from "@/shared/lib/paper-canvas";

export function drawBrief(
  canvas: HTMLCanvasElement,
  scenes: BriefScene[],
  index: number,
  progress: number,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("캔버스를 사용할 수 없습니다.");
  const scene = scenes[index]!;
  const paper = papers[index % papers.length]!;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 720, 1280);
  ctx.textBaseline = "top";
  ctx.fillStyle = palette.ink;
  ctx.font = '500 24px "Geist Mono",monospace';
  ctx.fillText("SEO Jing   /   Tech", 60, 84);
  ctx.fillText(
    String(index + 1).padStart(2, "0") +
      " / " +
      String(scenes.length).padStart(2, "0"),
    552,
    84,
  );
  ctx.fillRect(60, 142, 600, 2);
  const bottom = drawText(ctx, scene.title, {
    x: 60,
    y: 452,
    width: 600,
    height: 334,
    size: 62,
    face: "heading",
  });
  drawText(ctx, scene.body, {
    x: 60,
    y: bottom + 34,
    width: 600,
    height: 1090 - bottom,
    size: 36,
    face: "body",
  });
  ctx.font = '500 25px "Geist Mono",monospace';
  ctx.fillStyle = palette.ink;
  ctx.fillText("seojing.com/blog", 60, 1155);
  drawMotion(ctx, index, scenes.length, progress);
}

const papers = [
  palette.lemonIcing,
  palette.iceMelt,
  palette.peachDust,
  palette.almostAqua,
] as const;

// Only the stamp and progress bar change between frames of the same scene.
export function drawMotion(
  ctx: CanvasRenderingContext2D,
  index: number,
  count: number,
  progress: number,
) {
  ctx.fillStyle = papers[index % papers.length]!;
  ctx.fillRect(48, 201, 200, 200);
  ctx.fillRect(60, 1206, 600, 12);
  ctx.save();
  ctx.translate(148, 301);
  ctx.rotate(index * 0.34 + progress * 0.52);
  ctx.fillStyle = palette.highlight;
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.fillRect(-10, -89, 20, 88);
  }
  ctx.restore();
  ctx.fillStyle = palette.ink;
  ctx.fillRect(60, 1210, 600, 3);
  ctx.fillStyle = palette.highlight;
  ctx.fillRect(60, 1208, (600 * (index + progress)) / count, 8);
}
