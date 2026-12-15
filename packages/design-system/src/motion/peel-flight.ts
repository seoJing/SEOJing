export type Edge = "left" | "right" | "top" | "bottom";
type Bounds = Record<Edge, number>;

export function exitEdge(
  mesh: Float32Array,
  w: number,
  h: number,
  view: Bounds,
): Edge | null {
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  const focal = w * 3.2;
  for (let i = 0; i < mesh.length; i += 8) {
    const scale = focal / (focal - mesh[i + 2]!);
    const x = w / 2 + (mesh[i]! - w / 2) * scale;
    const y = h / 2 + (mesh[i + 1]! - h / 2) * scale;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (right <= view.left) return "left";
  if (left >= view.right) return "right";
  if (bottom <= view.top) return "top";
  if (top >= view.bottom) return "bottom";
  return null;
}

export function returnOffset(edge: Edge, w: number, h: number, view: Bounds) {
  const margin = 40;
  const x = Math.max(view.left - w / 2, Math.min(0, view.right - w / 2));
  const y = Math.max(view.top - h / 2, Math.min(0, view.bottom - h / 2));
  switch (edge) {
    case "left":
      return { x: view.left - w - margin, y };
    case "right":
      return { x: view.right + margin, y };
    case "top":
      return { x, y: view.top - h - margin };
    case "bottom":
      return { x, y: view.bottom + margin };
  }
}
