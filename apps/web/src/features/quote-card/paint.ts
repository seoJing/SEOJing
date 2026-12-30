import { seojingPalette as colors } from "@app/design-system/tokens";
import { drawText } from "@/shared/lib/paper-canvas";

export const themes = [
  { id: "paper", label: "종이" },
  { id: "sky", label: "하늘" },
  { id: "ink", label: "잉크" },
] as const;
export type QuoteTheme = (typeof themes)[number]["id"];

export function paintQuote(
  canvas: HTMLCanvasElement,
  copy: {
    theme: QuoteTheme;
    title: string;
    quote: string;
    url: string;
    author: string;
  },
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("캔버스를 열 수 없습니다.");
  const { theme, quote, title, url, author } = copy;
  const paper = {
    paper: colors.lemonIcing,
    sky: colors.iceMelt,
    ink: colors.paperDark,
  }[theme];
  const ink = theme === "ink" ? colors.paperSurface : colors.ink;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.fillStyle = ink;
  ctx.textBaseline = "top";
  ctx.font = "800 36px Paperlogy, sans-serif";
  ctx.fillText("SEO Jing", 76, 75);
  const labelStart = 76 + ctx.measureText("SEO Jing").width + 32;
  ctx.font = '500 23px "Geist Mono",monospace';
  ctx.fillText("Tech Blog", labelStart, 83);
  ctx.fillRect(76, 144, 928, 2);
  ctx.fillRect(76, 814, 928, 2);
  ctx.save();
  ctx.translate(962, 91);
  ctx.fillStyle = colors.highlight;
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.fillRect(-5, -40, 10, 39);
  }
  ctx.restore();
  ctx.fillStyle = colors.highlight;
  for (const x of [78, 144]) {
    ctx.beginPath();
    ctx.moveTo(x, 245);
    ctx.quadraticCurveTo(x, 193, x + 52, 185);
    ctx.lineTo(x + 52, 204);
    ctx.quadraticCurveTo(x + 22, 210, x + 22, 231);
    ctx.lineTo(x + 51, 231);
    ctx.lineTo(x + 51, 279);
    ctx.lineTo(x, 279);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = ink;
  drawText(ctx, quote, {
    x: 76,
    y: 300,
    width: 928,
    height: 480,
    size: 68,
    face: "heading",
    center: true,
  });
  drawText(ctx, title, {
    x: 76,
    y: 858,
    width: 928,
    height: 100,
    size: 32,
    face: "body",
  });
  ctx.font = "500 24px A2z, sans-serif";
  ctx.fillText(author, 76, 976, 180);
  const sourceStart = 76 + Math.min(ctx.measureText(author).width, 180) + 36;
  ctx.font = '500 21px "Geist Mono",monospace';
  ctx.fillText(
    url.replace(/^https?:\/\//, ""),
    sourceStart,
    976,
    1004 - sourceStart,
  );
}
