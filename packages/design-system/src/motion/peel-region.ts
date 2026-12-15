const SHADOW_PAD = 36;
const BUFFER_STEP = 64;

/** Bounds for the same face and shadow projections used by the vertex shader. */
export function peelRegion(
  vertices: Float32Array,
  w: number,
  h: number,
  left: number,
  top: number,
  vw: number,
  vh: number,
) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const cx = w / 2;
  const cy = h / 2;
  const focal = w * 3.2;
  for (let i = 0; i < vertices.length; i += 8) {
    const x = vertices[i]!;
    const y = vertices[i + 1]!;
    const z = vertices[i + 2]!;
    const scale = focal / (focal - z);
    const faceX = cx + (x - cx) * scale;
    const faceY = cy + (y - cy) * scale;
    const lift = Math.max(0, z);
    const shadowX = x + 0.3 * lift;
    const shadowY = y + 0.5 * lift;
    minX = Math.min(minX, faceX, shadowX - SHADOW_PAD);
    minY = Math.min(minY, faceY, shadowY - SHADOW_PAD);
    maxX = Math.max(maxX, faceX, shadowX + SHADOW_PAD);
    maxY = Math.max(maxY, faceY, shadowY + SHADOW_PAD);
  }
  const x0 = Math.max(0, Math.floor(left + minX));
  const y0 = Math.max(0, Math.floor(top + minY));
  const x1 = Math.min(vw, Math.ceil(left + maxX));
  const y1 = Math.min(vh, Math.ceil(top + maxY));
  if (x0 >= x1 || y0 >= y1) return null;

  // Round up the allocation so a moving edge doesn't resize the buffer every frame.
  const width = Math.min(vw, Math.ceil((x1 - x0) / BUFFER_STEP) * BUFFER_STEP);
  const height = Math.min(vh, Math.ceil((y1 - y0) / BUFFER_STEP) * BUFFER_STEP);
  return {
    left: Math.min(x0, vw - width),
    top: Math.min(y0, vh - height),
    width,
    height,
  };
}
