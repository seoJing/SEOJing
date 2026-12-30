/** Text layout shared by reader quote cards and the CMS video renderer. */
export async function loadPaperFonts() {
  if (document.fonts)
    await Promise.all([
      document.fonts.load("800 60px Paperlogy", "개발"),
      document.fonts.load("500 36px A2z", "소개"),
      document.fonts.load('500 24px "Geist Mono"', "SEO"),
    ]);
}

export function wrapText(
  text: string,
  width: number,
  measure: (line: string) => number,
) {
  let line = "";
  const lines: string[] = [];
  for (const word of text.trim().replace(/\s+/g, " ").split(" ")) {
    const candidate = line ? line + " " + word : word;
    if (measure(candidate) <= width) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const letter of word) {
      if (line && measure(line + letter) > width) {
        lines.push(line);
        line = "";
      }
      line += letter;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawText(
  context: CanvasRenderingContext2D,
  text: string,
  style: {
    x: number;
    y: number;
    width: number;
    height: number;
    size: number;
    face: "body" | "heading";
    center?: boolean;
  },
) {
  let { size, y } = style;
  let lines: string[];
  for (;;) {
    context.font =
      style.face === "heading"
        ? "800 " + size + "px Paperlogy, sans-serif"
        : "500 " + size + "px A2z, sans-serif";
    lines = wrapText(
      text,
      style.width,
      (line) => context.measureText(line).width,
    );
    if (lines.length * size * 1.47 <= style.height || size <= 18) break;
    size -= 2;
  }
  const step = size * 1.47;
  if (style.center) y += (style.height - lines.length * step) / 2;
  for (const line of lines) {
    context.fillText(line, style.x, y);
    y += step;
  }
  return y;
}
