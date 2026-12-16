/**
 * 종이 한 장이 대각선으로 넘어가는 장면을 2D 캔버스에 그린다. 페이지 전환과 인트로가 함께 쓴다.
 * - mode 0: 시작 모서리에서 종이가 쓸고 들어와 화면을 덮는다 (v = 덮인 길이)
 * - mode 1: 종이가 접힘선(v)을 따라 넘어가며 아래의 실제 페이지를 드러낸다
 * dir 1 은 오른쪽 아래 → 왼쪽 위, dir -1 은 그 반대(왼쪽 위 → 오른쪽 아래).
 */
type Pt = [number, number];

export type FlipOptions = {
  mode: 0 | 1;
  v: number;
  dir: 1 | -1;
  /** 종이 가운데에 쓰는 글(여러 줄 가능) */
  lines: string[];
  /** 글 투명도 0~1 */
  textAlpha: number;
};

/** 대각선 길이 = v 의 최댓값 */
export const flipLength = (w: number, h: number) => Math.hypot(w, h);

/** 반평면 s(p) >= c (above) 또는 s(p) <= c 로 다각형을 자른다 (Sutherland–Hodgman) */
function clip(poly: Pt[], s: (p: Pt) => number, c: number, above: boolean) {
  const out: Pt[] = [];
  const inside = (p: Pt) => (above ? s(p) >= c : s(p) <= c);
  for (let i = 0; i < poly.length; i++) {
    // Both indices are in bounds, including on the closing edge.
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const ia = inside(a);
    const ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) {
      const sa = s(a);
      const t = (c - sa) / (s(b) - sa);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

function path(ctx: CanvasRenderingContext2D, poly: Pt[]) {
  ctx.beginPath();
  poly.forEach(([x, y], i) => {
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  ctx.closePath();
}

export function drawFlip(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  o: FlipOptions,
) {
  ctx.clearRect(0, 0, W, H);
  const cs = getComputedStyle(
    document.querySelector(".resume-site") ?? document.documentElement,
  );
  const bg = cs.getPropertyValue("--background").trim() || "#f0eee9";
  const fg = cs.getPropertyValue("--foreground").trim() || "#25231f";
  const accent = cs.getPropertyValue("--accent").trim() || "#e5242f";

  const L = flipLength(W, H);
  const fwd = o.dir === 1;
  const O: Pt = fwd ? [W, H] : [0, 0]; // 시작 모서리
  const ux = (fwd ? -W : W) / L;
  const uy = (fwd ? -H : H) / L;
  const s = (p: Pt) => (p[0] - O[0]) * ux + (p[1] - O[1]) * uy;
  const rect: Pt[] = [
    [0, 0],
    [W, 0],
    [W, H],
    [0, H],
  ];

  /** 종이 한 장(앞/뒤). 철 구멍은 왼쪽 가장자리 */
  const sheet = (back: boolean) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = back ? "rgba(0,0,0,0.045)" : "rgba(255,255,255,0.18)";
    ctx.fillRect(0, 0, W, H);
    const hx = Math.max(22, W * 0.022);
    for (const k of [0.22, 0.5, 0.78]) {
      ctx.beginPath();
      ctx.arc(hx, H * k, 8, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.16)";
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(0,0,0,0.04)";
    ctx.lineWidth = 1;
    for (let y = 64; y < H; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    if (!back && o.lines.length && o.textAlpha > 0) {
      let size = Math.min(o.lines.length > 1 ? 48 : 80, Math.max(26, W * 0.04));
      ctx.font = `800 ${size}px Paperlogy, "A2z", sans-serif`;
      const widest = Math.max(
        ...o.lines.map((line) => ctx.measureText(line).width),
      );
      if (widest > W * 0.88) size *= (W * 0.88) / widest;
      const lh = size * 1.3;
      ctx.globalAlpha = o.textAlpha;
      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `800 ${size}px Paperlogy, "A2z", sans-serif`;
      const y0 = H / 2 - ((o.lines.length - 1) * lh) / 2;
      o.lines.forEach((t, i) => {
        ctx.fillText(t, W / 2, y0 + i * lh);
      });
      const last = o.lines[o.lines.length - 1]!;
      ctx.beginPath();
      ctx.arc(
        W / 2 + ctx.measureText(last).width / 2 + size * 0.3,
        y0 + (o.lines.length - 1) * lh + size * 0.28,
        size * 0.1,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  };

  if (o.mode === 0) {
    const g = o.v;
    const cover = clip(rect, s, g, false);
    if (cover.length < 3) return;
    ctx.save();
    const sh = ctx.createLinearGradient(
      O[0] + ux * g,
      O[1] + uy * g,
      O[0] + ux * (g + 60),
      O[1] + uy * (g + 60),
    );
    sh.addColorStop(0, "rgba(0,0,0,0.22)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh;
    path(ctx, clip(rect, s, g, true));
    ctx.fill();
    path(ctx, cover);
    ctx.clip();
    sheet(false);
    ctx.restore();
    return;
  }

  // 넘기는 중: 접힘선 f. s >= f 는 아직 붙어 있는 종이, s < f 가 뒤집혀 넘어간다
  const f = o.v;
  const flat = clip(rect, s, f, true);
  const peeled = clip(rect, s, f, false);
  if (f > 0) {
    const sh = ctx.createLinearGradient(
      O[0] + ux * f,
      O[1] + uy * f,
      O[0] + ux * (f - 80),
      O[1] + uy * (f - 80),
    );
    sh.addColorStop(0, "rgba(0,0,0,0.2)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    path(ctx, peeled);
    ctx.clip();
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (flat.length >= 3) {
    ctx.save();
    path(ctx, flat);
    ctx.clip();
    sheet(false);
    ctx.restore();
  }
  if (peeled.length >= 3 && flat.length >= 3) {
    // 반사: p' = p - 2(s(p) - f)u
    const k = 2 * (ux * O[0] + uy * O[1] + f);
    const m: Parameters<CanvasRenderingContext2D["transform"]> = [
      1 - 2 * ux * ux,
      -2 * ux * uy,
      -2 * ux * uy,
      1 - 2 * uy * uy,
      k * ux,
      k * uy,
    ];
    const flap = peeled.map(
      ([x, y]): Pt => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
    );
    ctx.save();
    path(ctx, flat); // 넘어온 면은 아직 붙은 종이 위에만 얹힌다
    ctx.clip();
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 36;
    ctx.shadowOffsetX = ux * 10;
    ctx.shadowOffsetY = uy * 10;
    path(ctx, flap);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.save();
    path(ctx, flap);
    ctx.clip();
    ctx.save();
    ctx.transform(...m);
    sheet(true);
    ctx.restore();
    const w = Math.min(f, 220);
    const gr = ctx.createLinearGradient(
      O[0] + ux * f,
      O[1] + uy * f,
      O[0] + ux * (f + w),
      O[1] + uy * (f + w),
    );
    gr.addColorStop(0, "rgba(0,0,0,0.2)");
    gr.addColorStop(0.5, "rgba(0,0,0,0.04)");
    gr.addColorStop(1, "rgba(255,255,255,0.12)");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    ctx.restore();
  }
}
