/** CSS 색 문자열(oklch 등) → 0~1 RGB. 2D 캔버스에 칠해서 읽는 방식이라 어떤 색 공간이든 해석됩니다. */
export function cssToRgb(color: string): [number, number, number] {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [1, 0.8, 0.5];
  ctx.fillStyle = "#000000";
  ctx.fillStyle = color;
  if (ctx.fillStyle === "#000000") {
    ctx.fillStyle = "#ffffff";
    ctx.fillStyle = color;
    if (ctx.fillStyle === "#ffffff") return [1, 0.8, 0.5];
  }
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  // The 1×1 read returns exactly one RGBA pixel.
  return [d[0]! / 255, d[1]! / 255, d[2]! / 255];
}
