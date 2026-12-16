import { gsap } from "gsap";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ui } from "../content/site";
import { HeroWall } from "./hero-wall";

vi.mock("gsap", () => ({
  gsap: { ticker: { add: vi.fn(), remove: vi.fn() } },
}));

type Tick = Parameters<typeof gsap.ticker.add>[0];

function setup({ reduced = true, onInteract = vi.fn() } = {}) {
  let now = 1000;
  let width = 400;
  let resize = () => {};
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const disconnect = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(cb: () => void) {
        resize = cb;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  vi.stubGlobal("devicePixelRatio", 3);
  const active = new Set<Tick>();
  vi.mocked(gsap.ticker.add).mockImplementation((fn) => {
    active.add(fn);
    return fn;
  });
  vi.mocked(gsap.ticker.remove).mockImplementation((fn) => {
    active.delete(fn);
  });
  const wall = document.createElement("div");
  const canvas = document.createElement("canvas");
  wall.appendChild(canvas);
  document.body.appendChild(wall);
  Object.defineProperties(wall, {
    offsetWidth: { get: () => width },
    offsetHeight: { value: 400 },
  });
  vi.spyOn(wall, "getBoundingClientRect").mockImplementation(
    () => new DOMRect(0, 0, width, 400),
  );
  let vertices = new Float32Array();
  // Replace the GPU only; events, physics, vertex generation and scheduling stay real.
  const gpu = {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    COMPILE_STATUS: 3,
    LINK_STATUS: 4,
    isContextLost: vi.fn(() => false),
    getExtension: vi.fn(),
    createProgram: vi.fn<() => object | null>(() => ({})),
    createShader: vi.fn((_type: number) => ({})),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => true),
    getShaderInfoLog: vi.fn(() => "invalid"),
    attachShader: vi.fn(),
    detachShader: vi.fn(),
    deleteShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: vi.fn(() => true),
    getProgramInfoLog: vi.fn(() => "invalid program"),
    useProgram: vi.fn(),
    getUniformLocation: vi.fn(),
    createBuffer: vi.fn<() => object | null>(() => ({})),
    bindBuffer: vi.fn(),
    bufferData: vi.fn(),
    getAttribLocation: vi.fn(),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    enable: vi.fn(),
    blendFunc: vi.fn(),
    viewport: vi.fn(),
    uniform2f: vi.fn(),
    clearColor: vi.fn(),
    clear: vi.fn(),
    drawElements: vi.fn<WebGLRenderingContext["drawElements"]>(),
    deleteBuffer: vi.fn(),
    deleteProgram: vi.fn(),
    bufferSubData: vi.fn(
      (_target: number, _offset: number, data: Float32Array) => {
        vertices = data.slice();
      },
    ),
  };
  const context = vi
    .spyOn(canvas, "getContext")
    .mockReturnValue(gpu as unknown as WebGLRenderingContext);
  const hero = new HeroWall(
    wall,
    canvas,
    {
      cols: 2,
      rows: 1,
      cells: [
        { x: 0, y: 0, i: 0 },
        { x: 1, y: 0, i: 1 },
      ],
    },
    {
      headerH: 0,
      tones: [
        [1, 0, 0],
        [1, 0.5, 0],
        [1, 1, 0],
        [0.5, 1, 0],
        [0, 1, 0],
      ],
      toneOf: (i) => i * 8,
      tiltOf: () => 0,
      onInteract,
    },
    reduced,
  );
  cleanup = () => hero.unmount();
  return {
    hero,
    mountInteractive() {
      hero.mount();
      hero.showStatic();
    },
    wall,
    canvas,
    gpu,
    context,
    onInteract,
    disconnect,
    active,
    vertices: () => vertices,
    resizeTo(value: number) {
      width = value;
      resize();
    },
    frame(count = 1) {
      for (let i = 0; i < count; i++) {
        now += 1000 / 30;
        for (const tick of [...active])
          tick(now / 1000, 1000 / 30, Math.round(now * 0.03), 0);
      }
    },
    pointer(
      type: string,
      x: number,
      y: number,
      target: EventTarget = wall,
      ms = 16,
      button = 0,
      pointerId = 1,
    ) {
      now += ms;
      const event = new MouseEvent(type, {
        clientX: x,
        clientY: y,
        button,
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(event, "timeStamp", { value: now });
      Object.defineProperty(event, "pointerId", { value: pointerId });
      target.dispatchEvent(event);
      return event;
    },
    center(tone = 0) {
      // Extract the note body (not its shadow), by its unique color rather than draw order.
      for (let base = 40; base < vertices.length; base += 80) {
        if (vertices[base + 5] !== tone) continue;
        let x = 0;
        let y = 0;
        for (let vertex = base; vertex < base + 40; vertex += 10) {
          const [vx, vy] = vertices.subarray(vertex, vertex + 2);
          if (vx === undefined || vy === undefined)
            throw new Error("Incomplete note vertices");
          x += vx / 4;
          y += vy / 4;
        }
        return { x, y };
      }
      throw new Error("Expected note vertices");
    },
  };
}

let cleanup: (() => void) | undefined;
beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("does not mount on a lost context returned by an existing canvas", () => {
  const h = setup();
  h.gpu.isContextLost.mockReturnValue(true);
  expect(() => h.hero.mount()).toThrow("WebGL context lost");
  expect(h.gpu.createProgram).not.toHaveBeenCalled();
  expect(h.gpu.drawElements).not.toHaveBeenCalled();
});

it("releases partial GPU initialization once when the second buffer fails", () => {
  const h = setup();
  h.gpu.createBuffer.mockReturnValueOnce({}).mockReturnValueOnce(null);
  expect(() => h.hero.mount()).toThrow("index buffer");
  h.hero.unmount();
  expect(h.gpu.deleteShader).toHaveBeenCalledTimes(2);
  expect(h.gpu.deleteBuffer).toHaveBeenCalledTimes(1);
  expect(h.gpu.deleteProgram).toHaveBeenCalledTimes(1);
});

it("does not let a second pointer take over the active drag", () => {
  const h = setup();
  h.hero.mount();
  const a = h.center();
  const b = h.center(1);
  h.pointer("pointerdown", a.x, a.y);
  expect(
    h.pointer("pointerdown", b.x, b.y, h.wall, 16, 0, 2).defaultPrevented,
  ).toBe(false);
  h.pointer("pointerup", b.x, b.y, window, 16, 0, 2);
  expect(
    h.pointer("pointerdown", b.x, b.y, h.wall, 16, 0, 2).defaultPrevented,
  ).toBe(false);
  h.pointer("pointerup", a.x, a.y, window);
  expect(
    h.pointer("pointerdown", b.x, b.y, h.wall, 16, 0, 2).defaultPrevented,
  ).toBe(true);
});

describe("포스트잇 벽", () => {
  it("clears the drag cursor when a resize cancels the active gesture", () => {
    const h = setup();
    h.hero.mount();
    const { x, y } = h.center();
    h.pointer("pointerdown", x, y);
    h.pointer("pointermove", x + 25, y, window);
    expect(h.wall.dataset.cursor).toBe(ui.cursor.hold);
    h.resizeTo(420);
    expect(h.wall.dataset.cursor).toBeUndefined();
  });
  it("returns a note released past the side of the wall to its home position", () => {
    const h = setup();
    h.hero.mount();
    const home = h.center();
    h.pointer("pointerdown", home.x, home.y);
    h.pointer("pointermove", home.x + 160, home.y, window);
    h.frame(20);
    h.pointer("pointermove", -400, home.y, window);
    h.frame(20);
    expect(h.center().x).toBeLessThan(0);
    h.pointer("pointerup", -400, home.y, window);
    h.frame(90);
    expect(h.center().x).toBeCloseTo(home.x);
    expect(h.center().y).toBeCloseTo(home.y);
  });
  it("returns the tile home instead of dropping it when the browser takes over a gesture", () => {
    const h = setup();
    h.hero.mount();
    const home = h.center();
    h.pointer("pointerdown", home.x, home.y);
    h.pointer("pointermove", home.x, 520, window);
    h.frame(20);
    h.pointer("pointermove", home.x, 880, window);
    h.frame(20);
    expect(h.center().y).toBeGreaterThan(h.wall.offsetHeight);
    h.pointer("pointercancel", home.x, 520, window);
    h.frame(90);
    expect(h.center().x).toBeCloseTo(home.x);
    expect(h.center().y).toBeCloseTo(home.y);
    expect(h.wall.dataset.cursor).toBeUndefined();
  });
  it("ignores pointer input until the notes are shown", () => {
    const h = setup({ reduced: false });
    h.hero.mount();
    h.pointer("pointermove", 176, 120);
    expect(h.wall.dataset.cursor).toBeUndefined();
    expect(h.pointer("pointerdown", 176, 120).defaultPrevented).toBe(false);
    expect(h.onInteract).not.toHaveBeenCalled();
  });

  it("keeps the notes still on hover with reduced motion", () => {
    const h = setup();
    h.hero.mount();
    const { x, y } = h.center();
    h.pointer("pointermove", x - 60, y);
    h.pointer("pointermove", x + 60, y, h.wall, 10);
    expect(h.active.size).toBe(0);
  });
  it("인트로가 끝나면 2배 해상도로 그린 뒤 쉬고, 실제 크기가 바뀔 때만 다시 그린다", () => {
    const h = setup({ reduced: false });
    h.hero.mount();
    expect(h.gpu.drawElements).not.toHaveBeenCalled();
    h.hero.startIntro();
    h.frame(4);
    expect(h.gpu.drawElements).toHaveBeenCalled();
    h.resizeTo(420);
    h.frame(30);
    expect(h.active.size).toBe(0);
    expect(h.canvas.width).toBe(840);
    expect(h.canvas.height).toBeGreaterThan(800);
    expect(h.gpu.drawElements.mock.lastCall?.[1]).toBe(24);
    h.gpu.drawElements.mockClear();
    h.resizeTo(420);
    expect(h.gpu.drawElements).not.toHaveBeenCalled();
    h.resizeTo(400);
    expect(h.gpu.drawElements).toHaveBeenCalledTimes(1);
    h.hero.unmount();
    cleanup = undefined;
    expect(h.disconnect).toHaveBeenCalledTimes(1);
    expect(h.gpu.deleteBuffer).toHaveBeenCalledTimes(2);
    expect(h.gpu.deleteProgram).toHaveBeenCalledTimes(1);
  });

  it.each(["unavailable", "shader", "program", "link"])(
    "WebGL 초기화 실패를 보고한다: %s",
    (kind) => {
      const h = setup();
      if (kind === "unavailable") h.context.mockReturnValue(null);
      if (kind === "shader") h.gpu.getShaderParameter.mockReturnValue(false);
      if (kind === "program") h.gpu.createProgram.mockReturnValueOnce(null);
      if (kind === "link") h.gpu.getProgramParameter.mockReturnValue(false);
      expect(() => h.hero.mount()).toThrow(
        kind === "link" ? "invalid program" : kind,
      );
      expect(h.gpu.drawElements).not.toHaveBeenCalled();
    },
  );

  it("짧게 뜯고 놓으면 제자리로 돌아오고 링크 위에서는 뜯지 않는다", () => {
    const h = setup();
    h.hero.mount();
    h.hero.startIntro();
    const home = h.center();
    const { x, y } = home;
    h.pointer("pointermove", x, y);
    expect(h.wall.dataset.cursor).toBe(ui.cursor.peel);
    const link = document.createElement("a");
    h.wall.appendChild(link);
    h.pointer("pointermove", x, y, link);
    expect(h.wall.dataset.cursor).toBeUndefined();
    expect(h.pointer("pointerdown", x, y, link).defaultPrevented).toBe(false);
    expect(h.pointer("pointerdown", x, y, h.wall, 16, 2).defaultPrevented).toBe(
      false,
    );
    expect(h.pointer("pointerdown", 4, 4).defaultPrevented).toBe(false);
    expect(h.pointer("pointerdown", x, y).defaultPrevented).toBe(true);
    h.frame();
    h.pointer("pointermove", x + 30, y, window);
    h.frame(4);
    expect(h.center().x).toBeGreaterThan(x + 5);
    h.pointer("pointerup", x + 30, y, window);
    h.frame(45);
    expect(h.center()).toEqual(home);
    expect(h.active.size).toBe(0);
    expect(h.onInteract).toHaveBeenCalledTimes(1);
  });

  it.each(["원래 자리", "다른 벽면", "본문"])(
    "뜯은 뒤 놓는 위치가 정착 지점을 결정한다: %s",
    (destination) => {
      const h = setup();
      h.hero.mount();
      const home = h.center();
      const { x, y } = home;
      h.pointer("pointerdown", x, y);
      h.pointer("pointermove", x + 160, y, window);
      h.frame(12);
      expect(h.center().x).toBeGreaterThan(x + 20);
      const grabOffset = x + 160 - h.center().x;
      const tx = (destination === "원래 자리" ? x : x - 110) + grabOffset;
      const ty = destination === "본문" ? 410 : y;
      h.pointer("pointermove", tx, ty, window);
      h.frame(25);
      h.pointer("pointerup", tx, ty, window);
      h.frame(90);
      expect(h.active.size).toBe(0);
      const landed = h.center();
      if (destination === "원래 자리") expect(landed).toEqual(home);
      if (destination === "다른 벽면") {
        expect(landed.x).toBeLessThan(x - 80);
        expect(Math.abs(landed.y - y)).toBeLessThan(3);
      }
      if (destination === "본문") expect(landed.y).toBeGreaterThan(400);
    },
  );

  it("약하게 쓸면 흔들린 뒤 돌아오고, 빠르게 쓸면 바닥에 떨어진다", () => {
    const h = setup({ reduced: false });
    h.mountInteractive();
    const home = h.center();
    const { x, y } = home;
    const attached = h.vertices();
    h.pointer("pointermove", x - 30, y);
    h.pointer("pointermove", x + 30, y, h.wall, 40);
    h.frame();
    expect(h.vertices()).not.toEqual(attached);
    h.frame(65);
    expect(h.center()).toEqual(home);
    h.pointer("pointerleave", 0, 0);
    h.pointer("pointermove", x - 60, y);
    h.pointer("pointermove", x + 60, y, h.wall, 10);
    h.frame(90);
    expect(h.center().y).toBeGreaterThan(400);
    expect(h.active.size).toBe(0);
  });

  it("떨어진 타일은 본문 경계에서 서로 다른 높이로 흩어진다", () => {
    const h = setup({ reduced: false });
    h.mountInteractive();
    const { x, y } = h.center(0);
    h.pointer("pointermove", x - 60, y);
    for (const value of [0.5, 0.5, 0.5, 0.2, 0.5, 0.5, 0.5, 0.8]) {
      vi.mocked(Math.random).mockReturnValueOnce(value);
    }
    h.pointer("pointermove", h.center(1).x + 60, y, h.wall, 10);
    h.frame(90);
    expect(h.center(1).y - h.center(0).y).toBeGreaterThan(40);
    const landed = h.center(1);
    expect(landed.y).toBeGreaterThan(h.wall.offsetHeight);
    const below = document.createElement("section");
    const link = document.createElement("a");
    link.href = "/blog";
    below.appendChild(link);
    document.body.appendChild(below);
    expect(
      h.pointer("pointerdown", landed.x, landed.y, link).defaultPrevented,
    ).toBe(false);
    expect(
      h.pointer("pointerdown", landed.x, landed.y, below).defaultPrevented,
    ).toBe(true);
    h.hero.unmount();
    expect(h.wall.dataset.cursor).toBeUndefined();
    expect(
      h.pointer("pointerdown", landed.x, landed.y, below).defaultPrevented,
    ).toBe(false);
  });

  it("아래로 200px 스크롤한 뒤에만 가까운 순서대로 자동 복귀한다", () => {
    vi.stubGlobal("scrollY", 100);
    const h = setup({ reduced: false });
    h.mountInteractive();
    const homes = [h.center(0), h.center(1)];
    h.pointer("pointermove", homes[0]!.x - 60, homes[0]!.y);
    h.pointer("pointermove", homes[1]!.x + 60, homes[1]!.y, h.wall, 10);
    h.frame(90);
    const dropped = [h.center(0), h.center(1)];
    const distances = dropped.map(({ x, y }, i) =>
      Math.hypot(x - homes[i]!.x, y - homes[i]!.y),
    );
    const near = distances[0]! < distances[1]! ? 0 : 1;
    const far = 1 - near;

    // From scrollY 100, these deltas are +100, −40, +139, then +1 = 200.
    for (const y of [200, 160, 299]) {
      vi.stubGlobal("scrollY", y);
      window.dispatchEvent(new Event("scroll"));
      h.frame(30);
      expect([h.center(0), h.center(1)]).toEqual(dropped);
    }

    vi.stubGlobal("scrollY", 300);
    window.dispatchEvent(new Event("scroll"));
    h.frame(2);
    expect(h.center(near).y).toBeLessThan(dropped[near]!.y);
    expect(h.center(far)).toEqual(dropped[far]);
    h.frame(85);
    expect([h.center(0), h.center(1)]).toEqual(homes);
    expect(h.active.size).toBe(0);
  });

  it("스크롤이 진행 중인 드래그를 가로채지 않는다", () => {
    vi.stubGlobal("scrollY", 0);
    const h = setup();
    h.hero.mount();
    const { x, y } = h.center();
    h.pointer("pointerdown", x, y);
    h.pointer("pointermove", x + 25, y, window);
    h.frame();
    expect(h.wall.dataset.cursor).toBe(ui.cursor.hold);
    vi.stubGlobal("scrollY", 30);
    window.dispatchEvent(new Event("scroll"));
    h.pointer("pointermove", x + 30, y, window);
    expect(h.wall.dataset.cursor).toBe(ui.cursor.hold);
    h.pointer("pointerup", x + 30, y, window);
    h.frame(80);
    expect(h.center()).toEqual({ x, y });
  });
});
