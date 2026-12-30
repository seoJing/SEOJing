import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drawBrief } from "./paint";
import { encodeBrief } from "./encoder";
import { briefCaptions } from "./brief";

const media = vi.hoisted(() => ({
  codec: vi.fn(),
  add: vi.fn(),
  start: vi.fn(),
  cancel: vi.fn(),
  finish: vi.fn(),
  format: vi.fn(),
  webm: vi.fn(),
  payload: new ArrayBuffer(8),
}));

vi.mock("mediabunny", () => ({
  BufferTarget: class {
    get buffer() {
      return media.payload;
    }
  },
  CanvasSource: class {
    add = media.add;
  },
  getFirstEncodableVideoCodec: media.codec,
  Mp4OutputFormat: class {
    constructor(options: unknown) {
      media.format(options);
    }
  },
  WebMOutputFormat: class {
    constructor() {
      media.webm();
    }
  },
  Quality: class {},
  Output: class {
    state = "pending";
    addVideoTrack = vi.fn();
    async start() {
      await media.start();
      this.state = "started";
    }
    async finalize() {
      await media.finish();
      this.state = "finalized";
    }
    cancel = media.cancel;
  },
}));

const scenes = [
  { title: "슬라이드", body: "본문" },
  { title: "다음", body: "설명" },
];

function setup() {
  const ctx = {
    fillRect: vi.fn(),
    fillText: vi.fn(),
    rotate: vi.fn(),
    translate: vi.fn(),
    restore: vi.fn(),
    save: vi.fn(),
    measureText: (text: string) => ({ width: text.length * 32 }),
  };
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1280;
  Object.defineProperty(canvas, "getContext", {
    value: () => ctx,
    configurable: true,
  });
  return { controller: new AbortController(), canvas, ctx, tick: vi.fn() };
}

beforeEach(() => {
  media.payload = new ArrayBuffer(8);
  media.codec.mockResolvedValue("avc");
});
afterEach(() => {
  vi.resetAllMocks();
});

describe("local video encoding", () => {
  it("writes seekable scene boundaries and the exact WebVTT timeline, independent of the wall clock", async () => {
    const { canvas, controller, tick, ctx } = setup();
    const result = await encodeBrief(canvas, scenes, controller.signal, tick);
    expect(media.codec).toHaveBeenCalledWith(
      ["avc", "vp9", "vp8"],
      expect.objectContaining({ width: 720, height: 1280, frameRate: 24 }),
    );
    expect(media.format).toHaveBeenCalledWith({ fastStart: "in-memory" });
    expect(result.type).toBe("video/mp4");
    expect(result.size).toBe(8);
    expect(media.add).toHaveBeenCalledTimes(240);
    expect(media.add.mock.calls[0]).toEqual([0, 1 / 24, { keyFrame: true }]);
    expect(media.add.mock.calls[48]).toEqual([2, 1 / 24, { keyFrame: true }]);
    expect(media.add.mock.calls[119]).toEqual([
      119 / 24,
      1 / 24,
      { keyFrame: false },
    ]);
    expect(media.add.mock.calls[120]).toEqual([5, 1 / 24, { keyFrame: true }]);
    expect(media.add.mock.calls.at(-1)).toEqual([
      239 / 24,
      1 / 24,
      { keyFrame: false },
    ]);
    expect(briefCaptions(scenes)).toContain("00:00:05.000 --> 00:00:10.000");
    expect(tick.mock.calls.flat()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(ctx.fillText).toHaveBeenCalledWith("다음", 60, 452);
    expect(media.finish).toHaveBeenCalledOnce();
    expect(media.cancel).not.toHaveBeenCalled();
  });

  it.each(["vp9", "vp8"])(
    "saves WebM when only %s is available",
    async (codec) => {
      media.codec.mockResolvedValue(codec);
      const { canvas, controller, tick } = setup();
      const result = await encodeBrief(canvas, scenes, controller.signal, tick);
      expect(result.type).toBe("video/webm");
      expect(media.webm).toHaveBeenCalledOnce();
      expect(media.format).not.toHaveBeenCalled();
    },
  );

  it("handles missing codecs and empty input before opening an encoder", async () => {
    const { canvas, controller, tick } = setup();
    media.codec.mockResolvedValue(null);
    await expect(
      encodeBrief(canvas, [], controller.signal, tick),
    ).rejects.toThrow("장면");
    await expect(
      encodeBrief(canvas, scenes, controller.signal, tick),
    ).rejects.toMatchObject({ name: "NotSupportedError" });
    expect(media.start).not.toHaveBeenCalled();
  });
  it("does not start a job that was canceled during lazy loading", async () => {
    const { canvas, controller, tick } = setup();
    controller.abort();
    await expect(
      encodeBrief(canvas, scenes, controller.signal, tick),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(media.codec).not.toHaveBeenCalled();
  });
  it("stops queued frames on cancel", async () => {
    const { canvas, controller, tick } = setup();
    media.add.mockImplementationOnce(() => controller.abort());
    await expect(
      encodeBrief(canvas, scenes, controller.signal, tick),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(media.add).toHaveBeenCalledOnce();
    expect(media.cancel).toHaveBeenCalledOnce();
    expect(media.finish).not.toHaveBeenCalled();
  });
  it("releases the encoder after a failed frame", async () => {
    const { canvas, controller, tick } = setup();
    media.add.mockRejectedValueOnce(new Error("frame failed"));
    await expect(
      encodeBrief(canvas, scenes, controller.signal, tick),
    ).rejects.toThrow("frame failed");
    expect(media.cancel).toHaveBeenCalledOnce();
  });
  it("never offers an empty file", async () => {
    const { canvas, controller, tick } = setup();
    media.payload = new ArrayBuffer(0);
    await expect(
      encodeBrief(canvas, scenes, controller.signal, tick),
    ).rejects.toThrow("프레임");
  });
  it("handles long copy and an unavailable drawing context", async () => {
    const { canvas, ctx, controller, tick } = setup();
    drawBrief(
      canvas,
      [{ title: "긴 제목 ".repeat(40), body: "단어 ".repeat(40) }],
      0,
      0.9,
    );
    expect(ctx.fillText.mock.calls.length).toBeGreaterThan(9);
    Object.defineProperty(canvas, "getContext", { value: () => null });
    expect(() => drawBrief(canvas, scenes, 0, 0)).toThrow("캔버스");
    await expect(
      encodeBrief(canvas, scenes, controller.signal, tick),
    ).rejects.toThrow("캔버스");
  });
});
