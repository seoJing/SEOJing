/** 5x7 픽셀 글자. `#`가 포스트잇 한 장입니다. */
const GLYPHS = {
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  I: ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###."],
} as const;

type Glyph = keyof typeof GLYPHS;
const SEO: readonly Glyph[] = ["S", "E", "O"];
const JING: readonly Glyph[] = ["J", "I", "N", "G"];

export type Cell = { x: number; y: number; i: number };
export type PixelLayout = { cols: number; rows: number; cells: Cell[] };

function width(word: readonly Glyph[]) {
  return word.reduce((w, ch, k) => w + GLYPHS[ch][0].length + (k ? 1 : 0), 0);
}

function place(
  word: readonly Glyph[],
  x0: number,
  y0: number,
  out: Omit<Cell, "i">[],
) {
  let x = x0;
  for (const ch of word) {
    const g = GLYPHS[ch];
    g.forEach((row, y) => {
      for (let c = 0; c < row.length; c++)
        if (row[c] === "#") out.push({ x: x + c, y: y0 + y });
    });
    x += g[0].length + 1;
  }
}

/** single: 한 줄 "SEO JING" / stacked: 좁은 화면용 두 줄 */
export function buildLayout(mode: "single" | "stacked"): PixelLayout {
  const raw: Omit<Cell, "i">[] = [];
  let cols: number;
  let rows: number;
  if (mode === "single") {
    const gap = 3;
    cols = width(SEO) + gap + width(JING);
    rows = 7;
    place(SEO, 0, 0, raw);
    place(JING, width(SEO) + gap, 0, raw);
  } else {
    cols = width(JING);
    rows = 15;
    place(SEO, Math.floor((cols - width(SEO)) / 2), 0, raw);
    place(JING, 0, 8, raw);
  }
  return { cols, rows, cells: raw.map((c, i) => ({ ...c, i })) };
}

/** SSR/CSR이 같은 값을 만들도록 인덱스 기반의 고정 난수 */
export function hash01(i: number, salt = 0) {
  let h = (Math.imul(i + 1, 374761393) + Math.imul(salt, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
