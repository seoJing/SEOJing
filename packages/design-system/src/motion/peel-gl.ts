/**
 * 시뮬레이션이 만든 정점(매 프레임 바뀌는 메시)을 그리는 최소 WebGL 렌더러 (외부 3D 라이브러리 없음).
 * 표면은 DOM 캡처 텍스처, 뒷면은 종이색 + 윗부분의 접착 띠, 법선 기반 조명, 벽 그림자(지터링 다중 샘플).
 */

import { peelRegion } from "./peel-region.js";
import { assertPeelGrid } from "./peel-sim.js";

const UNIFORMS = [
  "uSize",
  "uPad",
  "uCanvas",
  "uF",
  "uShadow",
  "uJitter",
  "uTex",
  "uPaper",
  "uShadowAlpha",
  "uGlue",
] as const;
type Uniforms = Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;

const SHADOW_TAPS = Array.from({ length: 8 }, (_, i) => {
  const r = 9 * Math.sqrt((i + 0.5) / 8);
  const a = i * 2.399963;
  return [Math.cos(a) * r + 1, Math.sin(a) * r + 4] as const;
});

const VERT = `
precision highp float;
attribute vec3 aPos;
attribute vec3 aN;
attribute vec2 aUv;
uniform vec2 uSize;
uniform vec2 uPad;
uniform vec2 uCanvas;
uniform float uF;
uniform float uShadow;
uniform vec2 uJitter;
varying vec2 vUv;
varying vec3 vN;
varying float vFade;
void main() {
  vUv = aUv;
  vN = aN;
  float lift = max(aPos.z, 0.0);
  vFade = clamp(lift / (uSize.x * 0.7), 0.0, 1.0);
  vec2 q;
  float depth;
  if (uShadow > 0.5) {
    // 벽에 지는 그림자: 높이에 비례해 오른쪽 아래로 밀리고 퍼짐
    q = aPos.xy + vec2(0.3, 0.5) * lift + uJitter * (1.0 + min(lift * 0.012, 1.6));
    depth = 0.9;
  } else {
    vec2 c = uSize * 0.5;
    float k = uF / (uF - aPos.z);
    q = c + (aPos.xy - c) * k;
    depth = clamp(-aPos.z / (uSize.x * 1.5), -0.95, 0.95);
  }
  vec2 ndc = vec2((q.x + uPad.x) / uCanvas.x * 2.0 - 1.0, 1.0 - (q.y + uPad.y) / uCanvas.y * 2.0);
  gl_Position = vec4(ndc, depth, 1.0);
}
`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTex;
uniform vec3 uPaper;
uniform float uShadow;
uniform float uShadowAlpha;
uniform float uGlue;
varying vec2 vUv;
varying vec3 vN;
varying float vFade;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec4 tex = texture2D(uTex, vUv);
  if (uShadow > 0.5) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, tex.a * uShadowAlpha * (1.0 - 0.7 * vFade));
    return;
  }
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 L = normalize(vec3(-0.35, -0.55, 0.78));
  float d = max(dot(n, L), 0.0);
  // 종이는 무광: 반사광 없이 확산광(램버트)만 쓴다. 약하게만 명암을 줘서 평평할 때는 DOM과 같은 밝기
  float grain = hash(floor(gl_FragCoord.xy * 0.5)) * 0.022 - 0.011;
  if (gl_FrontFacing) {
    float shade = 0.78 + 0.28 * d + grain; // 평평할 때(d≈0.77)는 1.0에 가깝다
    gl_FragColor = vec4(tex.rgb * shade, tex.a);
  } else {
    // 뒷면: 종이색. 윗부분에는 두꺼운 접착 띠(살짝 반짝이고 결이 있음)
    vec3 base = uPaper;
    float inGlue = step(1.0 - uGlue, vUv.y);
    vec3 glue = mix(base, vec3(1.0, 0.94, 0.84), 0.3) * (0.95 + 0.06 * hash(floor(vUv * vec2(260.0, 90.0))));
    float edge = smoothstep(0.0, 0.012, abs(vUv.y - (1.0 - uGlue)));
    vec3 col = mix(base, glue, inGlue);
    col *= mix(0.86, 1.0, edge);
    float shade = 0.74 + 0.3 * d + grain;
    gl_FragColor = vec4(col * shade * tex.a, tex.a);
  }
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("shader");
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const error = gl.getShaderInfoLog(sh) ?? "shader error";
    gl.deleteShader(sh);
    throw new Error(error);
  }
  return sh;
}

function createPeelProgram(gl: WebGLRenderingContext) {
  const prog = gl.createProgram();
  if (!prog) throw new Error("program");
  const shaders: WebGLShader[] = [];
  try {
    shaders.push(compile(gl, gl.VERTEX_SHADER, VERT));
    shaders.push(compile(gl, gl.FRAGMENT_SHADER, FRAG));
    for (const shader of shaders) gl.attachShader(prog, shader);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    for (const shader of shaders) gl.detachShader(prog, shader);
    return prog;
  } catch (error) {
    gl.deleteProgram(prog);
    throw error;
  } finally {
    for (const shader of shaders) gl.deleteShader(shader);
  }
}

export class PeelGL {
  private gl: WebGLRenderingContext;
  private prog: WebGLProgram | null = null;
  private tex: WebGLTexture | null = null;
  private vbo: WebGLBuffer | null = null;
  private ibo: WebGLBuffer | null = null;
  private count: number;
  private u: Uniforms;

  private canvas: HTMLCanvasElement;
  private disposed = false;
  private left = 0;
  private top = 0;

  constructor(
    canvas: HTMLCanvasElement,
    texture: TexImageSource,
    private w: number,
    private h: number,
    private vw: number,
    private vh: number,
    private dpr: number,
    private nx: number,
    private ny: number,
    private glueFrac: number,
  ) {
    assertPeelGrid(nx, ny);
    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      depth: true,
    });
    if (!gl) throw new Error("webgl unavailable");
    this.gl = gl;
    this.canvas = canvas;

    try {
      const prog = createPeelProgram(gl);
      this.prog = prog;
      // biome-ignore lint/correctness/useHookAtTopLevel: WebGL의 gl.useProgram이지 React 훅이 아님
      gl.useProgram(prog);
      this.u = Object.fromEntries(
        UNIFORMS.map((name) => [name, gl.getUniformLocation(prog, name)]),
      ) as Uniforms;

      // 정점 버퍼(동적): [x,y,z, nx,ny,nz, u,v]
      this.vbo = gl.createBuffer();
      if (!this.vbo) throw new Error("vertex buffer");
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, nx * ny * 8 * 4, gl.DYNAMIC_DRAW);
      const stride = 32;
      const aPos = gl.getAttribLocation(prog, "aPos");
      const aN = gl.getAttribLocation(prog, "aN");
      const aUv = gl.getAttribLocation(prog, "aUv");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(aN);
      gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(aUv);
      gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, stride, 24);

      const idx = new Uint16Array((nx - 1) * (ny - 1) * 6);
      let k = 0;
      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const a = j * nx + i;
          const b = a + 1;
          const c = a + nx;
          const d = c + 1;
          idx[k++] = a;
          idx[k++] = b;
          idx[k++] = c;
          idx[k++] = b;
          idx[k++] = d;
          idx[k++] = c;
        }
      }
      this.count = idx.length;
      this.ibo = gl.createBuffer();
      if (!this.ibo) throw new Error("index buffer");
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);

      this.tex = gl.createTexture();
      if (!this.tex) throw new Error("texture");
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        texture,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(this.u.uTex, 0);

      gl.frontFace(gl.CW); // y를 뒤집어 투영하므로 화면상 시계 방향이 앞면
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(this.u.uSize, w, h);
      gl.uniform1f(this.u.uF, w * 3.2);
      gl.uniform1f(this.u.uGlue, glueFrac);
    } catch (error) {
      this.dispose();
      throw error;
    }
  }

  /** 노트의 왼쪽 위 모서리가 화면(뷰포트) 어디에 있는지. 스크롤될 때마다 갱신 */
  place(left: number, top: number) {
    this.left = left;
    this.top = top;
  }

  /** 뷰포트 크기가 바뀌었을 때 */
  resize(vw: number, vh: number, dpr: number) {
    this.vw = vw;
    this.vh = vh;
    this.dpr = dpr;
  }

  /** 종이 뒷면 색(0~1 RGB) */
  setPaper(r: number, g: number, b: number) {
    if (this.disposed) return;
    this.gl.uniform3f(this.u.uPaper, r, g, b);
  }

  /** 시뮬레이션 결과를 그린다. vertices는 PeelSim.fill()이 채운 배열 */
  render(vertices: Float32Array, shadowK: number) {
    if (this.disposed) return;
    const { gl, canvas, left, top, w, h, vw, vh, dpr } = this;
    const region = peelRegion(vertices, w, h, left, top, vw, vh);
    canvas.hidden = !region;
    if (!region) return;

    const pixelWidth = Math.round(region.width * dpr);
    const pixelHeight = Math.round(region.height * dpr);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    canvas.style.width = `${region.width}px`;
    canvas.style.height = `${region.height}px`;
    canvas.style.transform = `translate(${region.left}px, ${region.top}px)`;
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL의 gl.useProgram이지 React 훅이 아님
    gl.useProgram(this.prog);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(this.u.uCanvas, region.width, region.height);
    gl.uniform2f(this.u.uPad, left - region.left, top - region.top);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 1) 그림자: 황금각 나선으로 샘플링한 여러 장을 겹쳐 부드럽게
    gl.disable(gl.DEPTH_TEST);
    gl.uniform1f(this.u.uShadow, 1);
    // 평평할 때는 DOM의 평소 그림자가 맡고, 들릴수록 이쪽 그림자가 서서히 나타난다(전환 자국 없음)
    gl.uniform1f(this.u.uShadowAlpha, (0.352 / SHADOW_TAPS.length) * shadowK);
    for (const [x, y] of SHADOW_TAPS) {
      gl.uniform2f(this.u.uJitter, x, y);
      gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    }

    // 2) 노트 본체
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.uniform1f(this.u.uShadow, 0);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
  }

  destroy() {
    this.dispose();
  }

  private dispose() {
    if (this.disposed) return;
    this.disposed = true;
    const { gl } = this;
    if (this.tex) gl.deleteTexture(this.tex);
    if (this.vbo) gl.deleteBuffer(this.vbo);
    if (this.ibo) gl.deleteBuffer(this.ibo);
    if (this.prog) {
      gl.useProgram(null);
      gl.deleteProgram(this.prog);
    }
    this.tex = this.vbo = this.ibo = this.prog = null;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
