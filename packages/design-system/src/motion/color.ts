/** CSS 색 문자열(oklch 등) → 0~1 RGB. 2D 캔버스에 칠해서 읽는 방식이라 어떤 색 공간이든 해석됩니다. */
export function cssToRgb(color: string): [number, number, number] {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [1, 0.8, 0.5];
  ctx.fillStyle = "#000000";
  ctx.fillStyle = color;
  if (ctx.fillStyle === "#000000") {
    // Invalid assignments retain the old style; valid black must still work.
    ctx.fillStyle = "#ffffff";
    ctx.fillStyle = color;
    if (ctx.fillStyle === "#ffffff") return [1, 0.8, 0.5];
  }
  ctx.fillRect(0, 0, 1, 1);
  const [r = NaN, g = NaN, b = NaN] = ctx.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}
