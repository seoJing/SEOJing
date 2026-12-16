import { gsap } from "gsap";
import { ui } from "@/features/resume/content/site";

/**
 * 히어로 포스트잇 벽: 모든 타일을 캔버스 하나에, draw call 한 번으로 그립니다.
 *
 * 왜 이렇게 만드나
 *  - 이전 방식은 타일마다 DOM 요소 4개(약 420개)를 만들고, 움직일 때마다 스타일을 써서 재계산·합성을 일으켰습니다.
 *  - 이 방식은 상태를 Float32Array로 들고 CPU에서 물리를 계산한 뒤, 정점 버퍼 하나를 올려 한 번에 그립니다.
 *    DOM은 캔버스 1개뿐이라 스타일 재계산·레이아웃이 일어나지 않습니다.
 *  - 타일의 색·그라데이션·둥근 모서리·그림자는 프래그먼트 셰이더가 수식으로 그려서 텍스처가 필요 없습니다.
 *  - 움직이는 타일이 없으면 ticker에서 빠지고 아무것도 하지 않습니다.
 *
 * 포스트잇다운 동작
 *  - 윗변의 접착 띠가 축입니다. 붙어 있는 타일을 끌면 윗변을 축으로 들리고, 접착력을 넘게 당기면 떨어집니다.
 *  - 어느 방향(상하좌우)으로 끌어도 같은 규칙이고, 놓으면 다시 붙습니다.
 *  - 빠르게 쓸면 흔들리거나 떨어지고, 떨어진 타일은 본문 초입에 내려앉습니다.
 */

export type HeroLayout = {
  cols: number;
  rows: number;
  cells: { x: number; y: number; i: number }[];
};

type Opts = {
  /** 헤더 높이(px): 글자판이 놓일 영역의 위쪽 경계 */
  headerH: number;
  fillWidth?: boolean;
  /** 5단계 오렌지 톤의 0~1 RGB */
  tones: [number, number, number][];
  /** 타일별 정수 색 단계(1~5로 제한) */
  toneOf: (i: number, x: number, cols: number) => number;
  /** 타일별 고정 난수 기울기(도) */
  tiltOf: (i: number) => number;
  onInteract?: () => void;
};

const ATT = 0;
const TUG = 1;
const PULL = 2;
const FALL = 3;
const LAND = 4;
const SLIDE = 5;
const HELD = 6;
const SNAP = 7;
const HOME = 8;
const RETURN_TRIGGER = 200; // px
const LANDING_END = 76;

const GRAVITY = 1000;
const DRAG_Y = 3.0;
const DRAG_X = 2.2;
const TUG_MIN_SPEED = 500;
const SHOVE_MIN_SPEED = 900;
const FORCE_REF = 2900;
const STRESS_DECAY = 1.1;
const TUG_K = 170;
const TUG_C = 10;
const FLING_X = 0.5;
const FLING_Y = 0.4;
const DEG = Math.PI / 180;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const isDropped = (state: number) =>
  state === FALL || state === LAND || state === SLIDE;

const VERT = `
attribute vec2 aPos;
attribute vec2 aUv;
attribute vec3 aCol;
attribute vec3 aA;
uniform vec2 uCanvas;
varying vec2 vUv;
varying vec3 vCol;
varying vec3 vA;
void main() {
  vUv = aUv;
  vCol = aCol;
  vA = aA;
  gl_Position = vec4(aPos.x / uCanvas.x * 2.0 - 1.0, 1.0 - aPos.y / uCanvas.y * 2.0, 0.0, 1.0);
}
`;

const FRAG = `#extension GL_OES_standard_derivatives : enable
precision mediump float;
varying vec2 vUv;
varying vec3 vCol;
varying vec3 vA; // x: 투명도, y: 밝기, z: 1이면 그림자 쿼드
float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  vec2 p = vUv - 0.5;
  float d = sdBox(p, vec2(0.5), 0.04);
  if (vA.z > 0.5) {
    float a = (1.0 - smoothstep(-0.03, 0.3, d)) * vA.x * 0.17;
    gl_FragColor = vec4(0.0, 0.0, 0.0, a);
    return;
  }
  float aa = max(fwidth(d), 0.004);
  float cover = 1.0 - smoothstep(-aa, aa, d);
  vec3 base = vCol;
  float top = 1.0 - smoothstep(0.0, 0.5, vUv.y);
  vec3 col = mix(base, vec3(1.0), 0.16 * top);
  col = mix(col, base * 0.84, smoothstep(0.35, 1.0, vUv.y));
  float strip = 1.0 - smoothstep(0.0, 0.03, abs(vUv.y - 0.15));
  col += vec3(0.06) * strip;
  col *= vA.y;
  float a = cover * vA.x;
  gl_FragColor = vec4(col * a, a);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("shader");
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const error = gl.getShaderInfoLog(sh) ?? "compilation failed";
    gl.deleteShader(sh);
    throw new Error(
      `${type === gl.VERTEX_SHADER ? "vertex" : "fragment"} shader: ${error}`,
    );
  }
  return sh;
}

const FLOATS = 10; // x,y, u,v, r,g,b, alpha,shade,kind
const VPT = 8; // 타일당 정점: 그림자 쿼드 4 + 본체 쿼드 4

export class HeroWall {
  private gl: WebGLRenderingContext | null = null;
  private prog: WebGLProgram | null = null;
  private vbo: WebGLBuffer | null = null;
  private ibo: WebGLBuffer | null = null;
  private uCanvas: WebGLUniformLocation | null = null;
  private verts!: Float32Array;

  private n = 0;
  private W = 0;
  private H = 0;
  private canvasH = 0;
  private scrollY = 0;
  private returnDistance = 0;

  private size = 0;
  private dpr = 1;

  // Tile state (SoA): n slots per buffer (3n for RGB). Tile indices
  // come from bounded loops or are carried from them by order, hit, or active.
  private hx!: Float32Array;
  private hy!: Float32Array;
  private x!: Float32Array;
  private y!: Float32Array;
  private bx!: Float32Array; // 스웨이를 제외한 x
  private rot!: Float32Array; // 라디안
  private rb!: Float32Array; // 낙하 중 스웨이를 제외한 기준 회전
  private tilt!: Float32Array; // 라디안
  private vx!: Float32Array;
  private vy!: Float32Array;
  private vr!: Float32Array;
  private t!: Float32Array;
  private phase!: Float32Array;
  private freq!: Float32Array;
  private amp!: Float32Array;
  private targetY!: Float32Array;
  private scale!: Float32Array;
  private lift!: Float32Array; // 윗변을 축으로 들린 각(라디안)
  private flut!: Float32Array; // 가운데 축으로 팔랑이는 각(라디안)
  private delay!: Float32Array;
  private adh!: Float32Array;
  private stress!: Float32Array;
  private th!: Float32Array; // tug 각(도)
  private tw!: Float32Array;
  private zi!: Float32Array;
  private slap!: Float32Array;
  private introAt!: Float32Array;
  private quick!: Uint8Array;
  private st!: Uint8Array;
  private col!: Float32Array; // 타일별 RGB
  private order!: Uint16Array;

  private active = new Set<number>();
  private running = false;
  private introStart = -1;
  private introRunning = false;
  private introShown = false; // false면 아직 그리지 않음(인트로 커튼 뒤)
  private zTop = 1000;
  private ptr = { x: 0, y: 0, vx: 0, vy: 0, t: 0, has: false };
  private rect: DOMRect | null = null;
  private rectDirty = true;
  private ro?: ResizeObserver;
  private lastSize = "";
  private interacted = false;

  private held = -1;
  private pointerId: number | null = null;
  private grab = { x: 0, y: 0 };
  private pullI = -1;
  private pullStart = { x: 0, y: 0 };
  private pullHome = { x: 0, y: 0 };
  private pullLen = 0;

  constructor(
    private wall: HTMLElement,
    private canvas: HTMLCanvasElement,
    private layout: HeroLayout,
    private o: Opts,
    private reduced = false,
  ) {}

  mount() {
    if (this.gl) return;
    try {
      this.initialize();
    } catch (error) {
      this.unmount();
      throw error;
    }
  }

  private initialize() {
    if (this.layout.cells.length > 65536 / VPT)
      throw new RangeError("Hero wall exceeds 16-bit vertex indices");
    const gl = this.canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
    });
    if (!gl) throw new Error("webgl unavailable");
    if (gl.isContextLost()) throw new Error("WebGL context lost");
    this.gl = gl;
    gl.getExtension("OES_standard_derivatives");
    const prog = gl.createProgram();
    if (!prog) throw new Error("program");
    this.prog = prog;
    const shaders: WebGLShader[] = [];
    try {
      shaders.push(compile(gl, gl.VERTEX_SHADER, VERT));
      shaders.push(compile(gl, gl.FRAGMENT_SHADER, FRAG));
      for (const shader of shaders) gl.attachShader(prog, shader);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
        throw new Error(gl.getProgramInfoLog(prog) ?? "link");
      for (const shader of shaders) gl.detachShader(prog, shader);
    } finally {
      for (const shader of shaders) gl.deleteShader(shader);
    }
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL의 gl.useProgram이지 React 훅이 아님
    gl.useProgram(prog);
    this.uCanvas = gl.getUniformLocation(prog, "uCanvas");

    this.n = this.layout.cells.length;
    const n = this.n;
    const f = () => new Float32Array(n);
    this.hx = f();
    this.hy = f();
    this.x = f();
    this.y = f();
    this.bx = f();
    this.rot = f();
    this.rb = f();
    this.tilt = f();
    this.vx = f();
    this.vy = f();
    this.vr = f();
    this.t = f();
    this.phase = f();
    this.freq = f();
    this.amp = f();
    this.targetY = f();
    this.scale = f();
    this.lift = f();
    this.flut = f();
    this.delay = f();
    this.adh = f();
    this.stress = f();
    this.th = f();
    this.tw = f();
    this.zi = f();
    this.slap = f();
    this.introAt = f();
    this.quick = new Uint8Array(n);
    this.st = new Uint8Array(n);
    this.col = new Float32Array(n * 3);
    this.order = new Uint16Array(n);
    this.verts = new Float32Array(n * VPT * FLOATS);

    // 정점/인덱스 버퍼: 타일마다 쿼드 2개(그림자, 본체)
    this.vbo = gl.createBuffer();
    if (!this.vbo) throw new Error("vertex buffer");
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.verts.byteLength, gl.DYNAMIC_DRAW);
    const stride = FLOATS * 4;
    const attr = (name: string, size: number, off: number) => {
      const loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off * 4);
    };
    attr("aPos", 2, 0);
    attr("aUv", 2, 2);
    attr("aCol", 3, 4);
    attr("aA", 3, 7);
    const idx = new Uint16Array(n * 2 * 6);
    for (let q = 0; q < n * 2; q++) {
      const b = q * 4;
      const o = q * 6;
      idx[o] = b;
      idx[o + 1] = b + 1;
      idx[o + 2] = b + 2;
      idx[o + 3] = b + 1;
      idx[o + 4] = b + 3;
      idx[o + 5] = b + 2;
    }
    this.ibo = gl.createBuffer();
    if (!this.ibo) throw new Error("index buffer");
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    for (let i = 0; i < n; i++) {
      const c = this.layout.cells[i]!;
      const tone =
        this.o.tones[
          clamp(this.o.toneOf(c.i, c.x, this.layout.cols), 1, 5) - 1
        ]!;
      this.col[i * 3] = tone[0];
      this.col[i * 3 + 1] = tone[1];
      this.col[i * 3 + 2] = tone[2];
      this.adh[i] = rand(0.8, 1.25);
    }

    this.layoutTiles();
    this.wall.addEventListener("pointermove", this.onMove, { passive: true });
    this.wall.addEventListener("pointerdown", this.onDown);
    this.wall.addEventListener("pointerleave", this.onLeave);
    window.addEventListener("pointerdown", this.onLandingDown);
    window.addEventListener("pointermove", this.onLandingMove, {
      passive: true,
    });
    this.scrollY = window.scrollY;
    window.addEventListener("scroll", this.onScroll, { passive: true });
    window.addEventListener("resize", this.markRect, { passive: true });
    this.ro = new ResizeObserver(() => {
      const size = `${this.wall.offsetWidth}x${this.wall.offsetHeight}`;
      if (size === this.lastSize) return;
      this.lastSize = size;
      this.rectDirty = true;
      this.layoutTiles();
    });
    this.ro.observe(this.wall);
    if (this.reduced) this.showStatic();
  }

  unmount() {
    const gl = this.gl;
    if (!gl) return;
    this.wall.removeEventListener("pointermove", this.onMove);
    this.wall.removeEventListener("pointerdown", this.onDown);
    this.wall.removeEventListener("pointerleave", this.onLeave);
    window.removeEventListener("pointerdown", this.onLandingDown);
    window.removeEventListener("pointermove", this.onLandingMove);
    window.removeEventListener("scroll", this.onScroll);
    window.removeEventListener("resize", this.markRect);
    this.endWinListeners();
    this.ro?.disconnect();
    this.ro = undefined;
    gsap.ticker.remove(this.tick);
    this.running = false;
    this.active.clear();
    this.setCursor("");
    if (this.vbo) gl.deleteBuffer(this.vbo);
    if (this.ibo) gl.deleteBuffer(this.ibo);
    if (this.prog) {
      gl.useProgram(null);
      gl.deleteProgram(this.prog);
    }
    // React can reuse the same canvas, so release resources without losing its context.
    this.gl = this.vbo = this.ibo = this.prog = null;
  }

  /** 인트로 커튼이 끝난 뒤: 한 장씩 탁탁 붙는 등장 연출 */
  startIntro() {
    if (this.reduced || !this.gl || this.introShown) return;
    this.introShown = true;
    this.introStart = performance.now();
    this.introRunning = true;
    for (let i = 0; i < this.n; i++) {
      const c = this.layout.cells[i]!;
      this.introAt[i] = c.x * 16 + (c.i % 7) * 13 + rand(0, 60);
    }
    this.wake();
  }

  private onScroll = () => {
    this.markRect();
    const y = window.scrollY;
    const delta = y - this.scrollY;
    this.scrollY = y;
    if (!this.st.some(isDropped)) {
      this.returnDistance = 0;
      return;
    }
    this.returnDistance = Math.max(0, this.returnDistance + delta);
    if (this.returnDistance < RETURN_TRIGGER || delta <= 0) return;
    this.returnDistance = 0;

    const dropped: { i: number; distance: number }[] = [];
    for (let i = 0; i < this.n; i++) {
      if (isDropped(this.st[i]!)) {
        dropped.push({
          i,
          distance: Math.hypot(
            this.x[i]! - this.hx[i]!,
            this.y[i]! - this.hy[i]!,
          ),
        });
      }
    }
    dropped.sort((a, b) => a.distance - b.distance);
    const step = Math.min(0.12, 0.65 / dropped.length);
    dropped.forEach(({ i }, order) => {
      this.quick[i] = 0;
      this.delay[i] = order * step;
      this.zi[i] = ++this.zTop;
      this.setState(i, HOME);
    });
    this.wake();
  };

  showStatic() {
    if (!this.gl) return;
    this.introShown = true;
    this.introRunning = false;
    this.draw();
  }

  // ───────────── 레이아웃 ─────────────
  private layoutTiles() {
    if (!this.gl) return;
    const wall = this.wall;
    this.W = wall.offsetWidth;
    this.H = wall.offsetHeight;
    this.canvasH = this.H + LANDING_END + 52; // 착지 위치와 그림자를 모두 포함
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.W * this.dpr);
    this.canvas.height = Math.round(this.canvasH * this.dpr);
    this.canvas.style.width = `${this.W}px`;
    this.canvas.style.height = `${this.canvasH}px`;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.gl.uniform2f(this.uCanvas, this.W, this.canvasH);

    const { cols, rows, cells } = this.layout;
    const widthCell = this.o.fillWidth
      ? (this.W - 8) / cols
      : Math.min((0.88 * this.W) / cols, 48);
    const zoneTop = this.o.headerH + 16;
    // Fit resting notes above the next section; falling notes still use the taller canvas.
    const cell = Math.min(widthCell, (this.H - zoneTop - 16) / rows);
    this.size = cell * 0.86;
    const zoneH = Math.max(this.H * 0.6 - this.o.headerH, rows * cell);
    const x0 = (this.W - cols * cell) / 2;
    const y0 = zoneTop + (zoneH - rows * cell) / 2;
    this.active.clear();
    this.returnDistance = 0;
    this.endWinListeners();
    this.onLeave();
    this.held = -1;
    this.pullI = -1;
    for (let i = 0; i < this.n; i++) {
      const c = cells[i]!;
      this.hx[i] = this.x[i] = this.bx[i] = x0 + (c.x + 0.5) * cell;
      this.hy[i] = this.y[i] = y0 + (c.y + 0.5) * cell;
      this.rot[i] = this.rb[i] = this.tilt[i] = this.o.tiltOf(c.i) * DEG;
      this.scale[i] = 1;
      this.lift[i] = this.flut[i] = this.vx[i] = this.vy[i] = this.vr[i] = 0;
      this.th[i] = this.tw[i] = this.stress[i] = this.slap[i] = 0;
      this.zi[i] = i;
      this.st[i] = ATT;
    }
    if (this.introShown && !this.introRunning) this.draw();
    else if (this.introRunning) this.wake();
  }

  // ───────────── 렌더링 ─────────────
  private markRect = () => {
    this.rectDirty = true;
  };

  /** 한 프레임 그리기: 정점을 한꺼번에 다시 만들어 올리고 draw call 한 번 */
  private draw() {
    if (!this.introShown) return;
    const { gl, n, verts } = this;
    if (!gl) return;
    const now = performance.now();
    // 그리는 순서(페인터 알고리즘): zi 오름차순. 거의 정렬된 상태라 삽입 정렬이 빠르다
    const ord = this.order;
    for (let i = 0; i < n; i++) ord[i] = i;
    for (let a = 1; a < n; a++) {
      const v = ord[a]!;
      const z = this.zi[v]!;
      let b = a - 1;
      while (b >= 0 && this.zi[ord[b]!]! > z) {
        ord[b + 1] = ord[b]!;
        b--;
      }
      ord[b + 1] = v;
    }
    const cx = this.W / 2;
    const cy = this.H / 2;
    const F = this.W * 3;
    let o = 0;
    for (let k = 0; k < n; k++) {
      const i = ord[k]!;
      let X = this.x[i]!;
      let Y = this.y[i]!;
      let rot = this.rot[i]!;
      let sc = this.scale[i]!;
      let alpha = 1;
      // 등장 연출
      if (this.introRunning) {
        const p = clamp((now - this.introStart - this.introAt[i]!) / 520, 0, 1);
        const e = 1 - (1 - p) ** 3;
        const back = p < 1 ? 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2 : 1; // 살짝 튕기며 안착
        sc *= 1 + 0.7 * (1 - back) * (1 - p);
        Y -= 14 * (1 - e);
        rot -= 8 * DEG * (1 - e);
        alpha = clamp(p * 3, 0, 1);
      }
      // 탁 붙을 때 눌리는 효과
      if (this.slap[i]! > 0) sc *= 1 + 0.4 * this.slap[i]!;
      // 흔들림(tug): 윗변 중앙을 축으로 회전 → 중심이 축 둘레로 이동
      let th = 0;
      if (this.st[i] === TUG) th = this.th[i]! * DEG;
      const hs = (this.size / 2) * sc;
      if (th !== 0) {
        X -= hs * Math.sin(th);
        Y += hs * (Math.cos(th) - 1);
        rot += th;
      }
      const sr = Math.sin(rot);
      const cr = Math.cos(rot);
      const lift = this.lift[i]!;
      const fl = this.flut[i]!;
      const cl = Math.cos(lift);
      const sl = Math.sin(lift);
      const cf = Math.cos(fl);
      const sf = Math.sin(fl);
      // 밝기: 들리거나 팔랑이면 빛을 덜 받음
      const shade =
        0.82 +
        0.18 * Math.min(Math.abs(cl), Math.abs(cf)) +
        0.06 * Math.max(0, Math.abs(Math.sin(fl)) * 0.0);
      const r = this.col[i * 3]!;
      const g = this.col[i * 3 + 1]!;
      const bch = this.col[i * 3 + 2]!;
      const lifted = Math.max(
        Math.sin(lift) * this.size,
        Math.abs(Math.sin(fl)) * hs,
      );
      // quad 0: 그림자(2배 크기 + 낙하 높이에 따라 더 아래로), quad 1: 본체
      for (let q = 0; q < 2; q++) {
        const ext = q === 0 ? 2 : 1;
        for (let c = 0; c < 4; c++) {
          const sx = c & 1 ? 1 : -1;
          const sy = c & 2 ? 1 : -1;
          const lx = sx * hs * ext;
          let ly = sy * hs * ext;
          let lz = 0;
          if (q === 1) {
            // 윗변(접착 띠)을 축으로 들림
            const yy = ly + hs;
            ly = -hs + yy * cl;
            lz = yy * sl;
            // 가운데 축으로 팔랑임
            const y2 = ly;
            ly = y2 * cf;
            lz += y2 * sf + 0;
          }
          const rx = lx * cr - ly * sr;
          const ry = lx * sr + ly * cr;
          let px = X + rx;
          let py = Y + ry;
          const k2 = F / (F - lz);
          px = cx + (px - cx) * k2;
          py = cy + (py - cy) * k2;
          if (q === 0) {
            px += 0.5;
            py += 1.6 + lifted * 0.3;
          }
          verts[o++] = px;
          verts[o++] = py;
          verts[o++] = q === 0 ? ((sx + 1) / 2) * 2 - 0.5 : (sx + 1) / 2; // 그림자는 uv -0.5..1.5
          verts[o++] = q === 0 ? ((sy + 1) / 2) * 2 - 0.5 : (sy + 1) / 2;
          verts[o++] = r;
          verts[o++] = g;
          verts[o++] = bch;
          verts[o++] = q === 0 ? alpha * (lifted > 2 ? 0.6 : 0.85) : alpha;
          verts[o++] = q === 0 ? 1 : shade;
          verts[o++] = q === 0 ? 1 : 0;
        }
      }
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts);
    gl.drawElements(gl.TRIANGLES, n * 12, gl.UNSIGNED_SHORT, 0);
  }

  // ───────────── 보조 ─────────────
  private wake() {
    if (this.running) return;
    this.running = true;
    gsap.ticker.add(this.tick);
  }

  private touch() {
    if (this.interacted) return;
    this.interacted = true;
    this.o.onInteract?.();
  }

  private setState(i: number, s: number) {
    if (s === HOME) this.tilt[i] = this.o.tiltOf(this.layout.cells[i]!.i) * DEG;
    this.st[i] = s;
    if (s === ATT || s === LAND) this.active.delete(i);
    else this.active.add(i);
  }

  private toLocal(clientX: number, clientY: number) {
    if (this.rectDirty || !this.rect) {
      this.rect = this.wall.getBoundingClientRect();
      this.rectDirty = false;
    }
    const r = this.rect;
    return {
      x: (clientX - r.left) * (r.width ? this.W / r.width : 1),
      y: (clientY - r.top) * (r.height ? this.H / r.height : 1),
    };
  }

  private pickTarget(i: number) {
    this.targetY[i] = this.H + rand(4, LANDING_END);
    this.zi[i] = 200 + this.targetY[i]!;
  }

  /** 포인터 아래의 가장 위쪽 타일 */
  private hit(x: number, y: number) {
    let best = -1;
    let bz = -1e9;
    const r = this.size * 0.55;
    for (let i = 0; i < this.n; i++) {
      if (this.zi[i]! <= bz) continue;
      if (Math.abs(this.x[i]! - x) < r && Math.abs(this.y[i]! - y) < r) {
        best = i;
        bz = this.zi[i]!;
      }
    }
    return best;
  }

  private cursorLabel = "";
  /** 값이 바뀔 때만 DOM에 쓴다 (포인터가 움직일 때마다 쓰면 스타일 재계산이 매번 일어남) */
  private setCursor(label: string) {
    if (label === this.cursorLabel) return;
    this.cursorLabel = label;
    if (label) this.wall.dataset.cursor = label;
    else delete this.wall.dataset.cursor;
  }

  // ───────────── 포인터: 쓸기 ─────────────
  private onMove = (e: PointerEvent) => {
    if (!this.introShown || this.pointerId !== null) return;
    const target = e.target as HTMLElement;
    const { x, y } = this.toLocal(e.clientX, e.clientY);
    const t = e.timeStamp;
    const dt = (t - this.ptr.t) / 1000;
    let sx = x;
    let sy = y;
    if (this.ptr.has && dt > 0.001 && dt < 0.2) {
      this.ptr.vx = this.ptr.vx * 0.5 + ((x - this.ptr.x) / dt) * 0.5;
      this.ptr.vy = this.ptr.vy * 0.5 + ((y - this.ptr.y) / dt) * 0.5;
      sx = this.ptr.x;
      sy = this.ptr.y;
    } else {
      this.ptr.vx = this.ptr.vy = 0;
    }
    if (target.closest("button, a")) {
      this.setCursor("");
    } else if (this.held < 0 && this.pullI < 0) {
      const h = this.hit(x, y);
      this.setCursor(
        h < 0
          ? ""
          : this.st[h] === ATT || this.st[h] === TUG
            ? ui.cursor.peel
            : ui.cursor.hold,
      );
      const speed = Math.hypot(this.ptr.vx, this.ptr.vy);
      if (!this.reduced && this.ptr.has && speed > TUG_MIN_SPEED)
        this.sweep(sx, sy, x, y, speed);
    }
    this.ptr.x = x;
    this.ptr.y = y;
    this.ptr.t = t;
    this.ptr.has = true;
  };

  private onLeave = () => {
    if (this.pointerId !== null) return;
    this.ptr.has = false;
    this.ptr.vx = this.ptr.vy = 0;
    this.setCursor("");
  };

  private sweep(x0: number, y0: number, x1: number, y1: number, speed: number) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len2 = dx * dx + dy * dy || 1;
    const seg = Math.sqrt(len2);
    const extra = Math.min(speed, 3000) * 0.008;
    for (let i = 0; i < this.n; i++) {
      const s = this.st[i];
      if (s !== ATT && s !== TUG && s !== LAND) continue;
      const k = clamp(
        ((this.x[i]! - x0) * dx + (this.y[i]! - y0) * dy) / len2,
        0,
        1,
      );
      const zone = this.size * 0.55 + extra;
      if (
        Math.hypot(this.x[i]! - (x0 + dx * k), this.y[i]! - (y0 + dy * k)) >
        zone
      )
        continue;
      if (s === LAND) {
        if (speed > SHOVE_MIN_SPEED) this.shove(i);
        continue;
      }
      // 접착력: 힘이 충분하면 한 번에, 아니면 스트레스가 쌓이다가 떨어짐
      const f = speed / (FORCE_REF * this.adh[i]!);
      if (f >= 1) {
        this.knock(i);
        continue;
      }
      this.stress[i]! += (seg / (2 * zone)) * f * f * 0.75;
      if (this.stress[i]! >= 1) this.knock(i);
      else this.tug(i, f);
    }
  }

  private tug(i: number, f: number) {
    this.touch();
    if (this.st[i] === ATT) {
      this.th[i] = this.tw[i] = 0;
      this.setState(i, TUG);
      this.wake();
    }
    const dir = Math.sign(this.ptr.vx || this.ptr.vy) || 1;
    this.tw[i] = clamp(this.tw[i]! + dir * (160 + 320 * f), -750, 750);
  }

  private knock(i: number) {
    this.touch();
    this.th[i] = this.tw[i] = this.stress[i] = 0;
    this.vx[i] = clamp(this.ptr.vx * FLING_X, -1200, 1200);
    this.vy[i] = clamp(this.ptr.vy * FLING_Y, -900, 900);
    this.vr[i] = clamp(this.ptr.vx * 0.06, -220, 220) * DEG;
    this.t[i] = 0;
    this.phase[i] = rand(0, Math.PI * 2);
    this.freq[i] = rand(2.6, 4.2);
    this.amp[i] = rand(0.7, 1.2);
    this.bx[i] = this.x[i]!;
    this.rb[i] = this.rot[i]!;
    this.lift[i] = 0;
    this.pickTarget(i);
    this.setState(i, FALL);
    this.wake();
  }

  private shove(i: number) {
    this.vx[i] = clamp(this.ptr.vx * 0.4, -900, 900);
    this.vr[i] = clamp(this.ptr.vx * 0.05, -120, 120) * DEG;
    this.setState(i, SLIDE);
    this.wake();
  }

  // The decorative canvas spills below the wall; keep underlying controls usable.
  private isLandingHit(e: PointerEvent) {
    if (
      !this.introShown ||
      this.pointerId !== null ||
      !(e.target instanceof Element)
    )
      return false;
    if (
      this.wall.contains(e.target) ||
      e.target.closest(
        "a, button, input, textarea, select, summary, [contenteditable], [tabindex], [role]",
      )
    )
      return false;
    const { x, y } = this.toLocal(e.clientX, e.clientY);
    if (x < 0 || x > this.W || y < this.H || y > this.canvasH) return false;
    const i = this.hit(x, y);
    return i >= 0 && this.st[i] === LAND;
  }

  private onLandingDown = (e: PointerEvent) => {
    if (this.isLandingHit(e)) this.onDown(e);
  };

  private onLandingMove = (e: PointerEvent) => {
    if (this.isLandingHit(e)) this.onMove(e);
  };

  // ───────────── 포인터: 뜯기 / 집기 ─────────────
  private onDown = (e: PointerEvent) => {
    if (
      !this.introShown ||
      this.pointerId !== null ||
      e.button !== 0 ||
      (e.target as HTMLElement).closest("button, a")
    )
      return;
    const { x, y } = this.toLocal(e.clientX, e.clientY);
    const i = this.hit(x, y);
    if (i < 0) return;
    this.pointerId = e.pointerId;
    this.touch();
    e.preventDefault();
    this.ptr.x = x;
    this.ptr.y = y;
    this.ptr.vx = this.ptr.vy = 0;
    this.ptr.t = e.timeStamp;
    if (this.st[i] === ATT || this.st[i] === TUG) {
      // 붙어 있는 타일: 접착을 이겨 내며 뜯는다
      this.th[i] = this.tw[i] = this.stress[i] = 0;
      this.pullI = i;
      this.pullStart = { x, y };
      this.pullHome = { x: this.x[i]!, y: this.y[i]! };
      this.pullLen = 0;
      this.zi[i] = ++this.zTop;
      this.setState(i, PULL);
    } else {
      this.beginHold(i, x, y);
    }
    window.addEventListener("pointermove", this.onWinMove);
    window.addEventListener("pointerup", this.onWinUp);
    window.addEventListener("pointercancel", this.onWinCancel);
    this.wake();
  };

  private beginHold(i: number, px: number, py: number) {
    this.held = i;
    this.pullI = -1;
    this.grab = { x: this.x[i]! - px, y: this.y[i]! - py };
    this.vx[i] = this.vy[i] = this.vr[i] = 0;
    this.scale[i] = 1.12;
    this.flut[i] = 0;
    this.lift[i] = Math.max(this.lift[i]!, 0.35);
    this.zi[i] = ++this.zTop;
    this.setState(i, HELD);
  }

  private endWinListeners() {
    this.pointerId = null;
    window.removeEventListener("pointermove", this.onWinMove);
    window.removeEventListener("pointerup", this.onWinUp);
    window.removeEventListener("pointercancel", this.onWinCancel);
  }

  private onWinMove = (e: PointerEvent) => {
    if (e.pointerId !== this.pointerId) return;
    const { x, y } = this.toLocal(e.clientX, e.clientY);
    const dt = (e.timeStamp - this.ptr.t) / 1000;
    if (dt > 0.001 && dt < 0.2) {
      this.ptr.vx = this.ptr.vx * 0.6 + ((x - this.ptr.x) / dt) * 0.4;
      this.ptr.vy = this.ptr.vy * 0.6 + ((y - this.ptr.y) / dt) * 0.4;
    }
    this.ptr.x = x;
    this.ptr.y = y;
    this.ptr.t = e.timeStamp;
    this.setCursor(ui.cursor.hold);
  };

  private onWinCancel = (e: PointerEvent) => {
    if (e.pointerId !== this.pointerId) return;
    const i = this.held >= 0 ? this.held : this.pullI;
    this.endWinListeners();
    this.held = this.pullI = -1;
    this.onLeave();
    if (i < 0) return;
    this.quick[i] = 1;
    this.delay[i] = 0;
    this.setState(i, HOME);
    this.wake();
  };

  private onWinUp = (e: PointerEvent) => {
    if (e.pointerId !== this.pointerId) return;
    this.endWinListeners();
    if (this.pullI >= 0) {
      // 접착을 못 이기고 놓음 → 다시 붙음
      const i = this.pullI;
      this.pullI = -1;
      this.quick[i] = 1;
      this.delay[i] = 0;
      this.setState(i, HOME);
      this.wake();
      return;
    }
    const i = this.held;
    this.held = -1;
    if (i < 0) return;
    this.scale[i] = 1;
    this.zi[i] = ++this.zTop;
    const nearHome =
      Math.hypot(this.x[i]! - this.hx[i]!, this.y[i]! - this.hy[i]!) <
      this.size * 2;
    const edge = this.size / 2;
    const beyondWall =
      this.x[i]! < edge || this.x[i]! > this.W - edge || this.y[i]! < edge;
    if (nearHome || beyondWall) {
      // 원래 자리 근처에 올려놓음 → 제자리로 돌아가 붙는다 (이웃 위에 겹쳐 붙지 않게)
      this.quick[i] = 1;
      this.delay[i] = 0;
      this.setState(i, HOME);
    } else if (this.y[i]! < this.H - this.size) {
      // 벽의 다른 곳에 올려놓음 → 그 자리에 다시 붙음
      this.tilt[i] = rand(-3, 3) * DEG;
      this.setState(i, SNAP);
    } else {
      // 본문 쪽에서 놓음 → 던진 방향으로 밀리며 내려앉음
      this.y[i] = Math.min(this.y[i]!, this.H + LANDING_END);
      this.bx[i] = this.x[i]!;
      this.rb[i] = this.rot[i]!;
      this.vx[i] = clamp(this.ptr.vx * 0.5, -1000, 1000);
      this.vy[i] = clamp(this.ptr.vy * 0.3, -500, 400);
      this.vr[i] = clamp(this.ptr.vx * 0.04, -150, 150) * DEG;
      this.t[i] = 0;
      this.phase[i] = rand(0, Math.PI * 2);
      this.freq[i] = rand(2.6, 4.2);
      this.amp[i] = 0.5;
      this.pickTarget(i);
      this.setState(i, FALL);
    }
    this.wake();
  };

  // ───────────── 프레임 루프 ─────────────
  private tick = (_time: number, deltaMs: number) => {
    const dt = Math.min(deltaMs / 1000, 1 / 30);
    if (this.introRunning) {
      const done =
        performance.now() - this.introStart > 520 + 16 * this.layout.cols + 160;
      if (done) this.introRunning = false;
    }
    for (const i of this.active) {
      switch (this.st[i]) {
        case PULL: {
          // 접착을 이겨 내며 끌려옴: 윗변을 축으로 들리고, 접착력을 넘게 당기면 떨어진다
          const dx = this.ptr.x - this.pullStart.x;
          const dy = this.ptr.y - this.pullStart.y;
          const len = Math.hypot(dx, dy);
          this.pullLen = len;
          const lim = this.size * 3.4 * this.adh[i]!;
          const stretch = Math.min(len * 0.42, this.size * 1.8);
          const k = 1 - Math.exp(-dt * 16);
          const tx = this.pullHome.x + (len ? (dx / len) * stretch : 0);
          const ty = this.pullHome.y + (len ? (dy / len) * stretch : 0);
          this.x[i]! += (tx - this.x[i]!) * k;
          this.y[i]! += (ty - this.y[i]!) * k;
          this.lift[i]! += (clamp(len / lim, 0, 1) * 1.15 - this.lift[i]!) * k;
          this.rot[i]! +=
            (this.tilt[i]! +
              clamp(dx / (this.size * 14), -0.4, 0.4) -
              this.rot[i]!) *
            k;
          if (len > lim) this.beginHold(i, this.ptr.x, this.ptr.y);
          break;
        }
        case TUG: {
          this.stress[i] = Math.max(0, this.stress[i]! - STRESS_DECAY * dt);
          this.tw[i]! += (-TUG_K * this.th[i]! - TUG_C * this.tw[i]!) * dt;
          this.th[i] = clamp(this.th[i]! + this.tw[i]! * dt, -26, 26);
          if (Math.abs(this.th[i]!) < 0.15 && Math.abs(this.tw[i]!) < 3) {
            this.th[i] = this.tw[i] = this.stress[i] = 0;
            this.setState(i, ATT);
          }
          break;
        }
        case FALL: {
          this.t[i]! += dt;
          this.vy[i]! += (GRAVITY - DRAG_Y * this.vy[i]!) * dt;
          this.vx[i]! -= this.vx[i]! * DRAG_X * dt;
          this.vr[i]! -= this.vr[i]! * 2 * dt;
          this.bx[i]! += this.vx[i]! * dt;
          this.y[i]! += this.vy[i]! * dt;
          this.rb[i]! += this.vr[i]! * dt;
          const remaining = this.targetY[i]! - this.y[i]!;
          const env =
            Math.min(1, this.t[i]! * 4) *
            clamp(remaining / 180, 0.06, 1) *
            this.amp[i]!;
          const minX = this.size;
          const maxX = this.W - this.size;
          if (this.bx[i]! < minX || this.bx[i]! > maxX) {
            this.bx[i] = clamp(this.bx[i]!, minX, maxX);
            this.vx[i]! *= -0.3;
          }
          const ph = this.phase[i]! + this.t[i]! * this.freq[i]!;
          this.x[i] = this.bx[i]! + Math.sin(ph) * 38 * env;
          // 팔랑임: 가운데 축으로 앞뒤로 뒤집히며 내려옴(착지가 가까워지면 줄어듦)
          this.flut[i] =
            Math.sin(ph * 1.7) * 0.9 * clamp(remaining / 120, 0, 1);
          this.lift[i] = 0;
          this.rot[i] = this.rb[i]! + Math.cos(ph) * 26 * DEG * env;
          if (remaining <= 0) {
            this.y[i] = this.targetY[i]!;
            this.x[i] = this.bx[i]!;
            this.flut[i] = 0;
            this.rot[i] = this.rb[i]! % (Math.PI * 2);
            this.setState(i, LAND);
          }
          break;
        }
        case SLIDE: {
          this.vx[i]! -= this.vx[i]! * 4.5 * dt;
          this.vr[i]! -= this.vr[i]! * 4.5 * dt;
          this.x[i] = clamp(
            this.x[i]! + this.vx[i]! * dt,
            this.size,
            this.W - this.size,
          );
          this.rot[i]! += this.vr[i]! * dt;
          if (Math.abs(this.vx[i]!) < 6 && Math.abs(this.vr[i]!) < 2 * DEG)
            this.setState(i, LAND);
          break;
        }
        case HELD: {
          const k = Math.min(1, dt * 18);
          this.x[i]! += (this.ptr.x + this.grab.x - this.x[i]!) * k;
          this.y[i]! += (this.ptr.y + this.grab.y - this.y[i]!) * k;
          this.rot[i]! +=
            (clamp(this.ptr.vx * 0.02, -16, 16) * DEG - this.rot[i]!) *
            Math.min(1, dt * 8);
          this.lift[i]! += (0.35 - this.lift[i]!) * k;
          break;
        }
        case SNAP: {
          const k = Math.min(1, dt * 10);
          this.rot[i]! += (this.tilt[i]! - this.rot[i]!) * k;
          this.lift[i]! += (0 - this.lift[i]!) * k;
          if (
            Math.abs(this.tilt[i]! - this.rot[i]!) < 0.004 &&
            this.lift[i]! < 0.01
          ) {
            this.rot[i] = this.tilt[i]!;
            this.lift[i] = 0;
            this.zi[i] =
              this.x[i] === this.hx[i] && this.y[i] === this.hy[i]
                ? i
                : ++this.zTop;
            this.setState(i, ATT);
          }
          break;
        }
        case HOME: {
          if (this.delay[i]! > 0) {
            this.delay[i] = this.delay[i]! - dt;
            break;
          }
          const k = 1 - Math.exp(-dt * (this.quick[i] ? 14 : 9));
          const hx = this.hx[i]!;
          const hy = this.hy[i]!;
          const tilt = this.tilt[i]!;
          this.x[i] = this.x[i]! + (hx - this.x[i]!) * k;
          this.y[i] = this.y[i]! + (hy - this.y[i]!) * k;
          this.rot[i] = this.rot[i]! + (tilt - this.rot[i]!) * k;
          this.scale[i] = this.scale[i]! + (1 - this.scale[i]!) * k;
          this.lift[i] = this.lift[i]! * (1 - k);
          this.flut[i] = this.flut[i]! * (1 - k);
          if (
            Math.abs(this.x[i]! - hx) < 0.6 &&
            Math.abs(this.y[i]! - hy) < 0.6 &&
            Math.abs(tilt - this.rot[i]!) < 0.005
          ) {
            this.x[i] = this.bx[i] = hx;
            this.y[i] = hy;
            this.rot[i] = tilt;
            this.scale[i] = 1;
            this.lift[i] = this.flut[i] = 0;
            this.zi[i] = i;
            this.setState(i, ATT);
            if (!this.quick[i]) this.slap[i] = 1;
            this.quick[i] = 0;
          }
          break;
        }
        default:
          break;
      }
    }
    // 탁 붙는 효과 감쇠
    let slapping = false;
    for (let i = 0; i < this.n; i++) {
      if (this.slap[i]! > 0) {
        this.slap[i] = Math.max(0, this.slap[i]! - dt / 0.38);
        slapping = true;
      }
    }
    this.draw();
    if (this.active.size === 0 && !this.introRunning && !slapping) {
      gsap.ticker.remove(this.tick);
      this.running = false;
    }
  };
}
