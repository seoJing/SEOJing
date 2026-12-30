import {
  BufferTarget,
  CanvasSource,
  getFirstEncodableVideoCodec,
  Mp4OutputFormat,
  Output,
  Quality,
  WebMOutputFormat,
} from "mediabunny";
import { loadPaperFonts } from "@/shared/lib/paper-canvas";
import { duration, type BriefScene } from "./brief";
import { drawBrief, drawMotion } from "./paint";

const fps = 24;

/** Encode the scene timeline directly so browser scheduling cannot shift captions. */
export async function encodeBrief(
  canvas: HTMLCanvasElement,
  scenes: BriefScene[],
  signal: AbortSignal,
  onTime: (second: number) => void,
) {
  signal.throwIfAborted();
  if (!scenes.length) throw new Error("먼저 장면을 추가해 주세요.");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("캔버스를 사용할 수 없습니다.");
  const quality = new Quality({ bitrate: 2_500_000 });
  const [codec] = await Promise.all([
    getFirstEncodableVideoCodec(["avc", "vp9", "vp8"], {
      width: canvas.width,
      height: canvas.height,
      frameRate: fps,
      quality,
    }),
    loadPaperFonts(),
  ]);
  signal.throwIfAborted();
  if (!codec)
    throw new DOMException(
      "지원하는 영상 코덱이 없습니다.",
      "NotSupportedError",
    );

  const mp4 = codec === "avc";
  const target = new BufferTarget();
  const output = new Output({
    format: mp4
      ? new Mp4OutputFormat({ fastStart: "in-memory" })
      : new WebMOutputFormat(),
    target,
  });
  const source = new CanvasSource(canvas, { codec, quality });
  output.addVideoTrack(source, { frameRate: fps });

  try {
    await output.start();
    let offset = 0;
    for (const [index, scene] of scenes.entries()) {
      const frames = duration(scene) * fps;
      for (let frame = 0; frame < frames; frame++) {
        signal.throwIfAborted();
        if (frame === 0) drawBrief(canvas, scenes, index, 0);
        else drawMotion(ctx, index, scenes.length, frame / (frames - 1));

        const timestamp = (offset + frame) / fps;
        if (frame % fps === 0) onTime(timestamp);
        // Place a keyframe at each cut and at two-second intervals within a scene.
        await source.add(timestamp, 1 / fps, {
          keyFrame: frame % (2 * fps) === 0,
        });
      }
      offset += frames;
    }
    signal.throwIfAborted();
    await output.finalize();
    signal.throwIfAborted();
    if (!target.buffer?.byteLength)
      throw new Error("저장된 프레임이 없습니다.");
    return new Blob([target.buffer], {
      type: mp4 ? "video/mp4" : "video/webm",
    });
  } finally {
    if (output.state === "started" || output.state === "pending") {
      await output.cancel();
    }
  }
}
