import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SummaryVideo } from "./SummaryVideo";

describe("SummaryVideo", () => {
  it("renders nothing when a post has no summary video", () => {
    const { container } = render(<SummaryVideo title="Post" />);

    expect(container).toBeEmptyDOMElement();
  });

  it("renders a SEOJing post summary video with captions track", () => {
    const { container } = render(
      <SummaryVideo
        title="Qwen3-TTS MLX를 검토했지만 Supertonic3로 돌아온 이유"
        video={{
          src: "/summary-videos/okayJing/voice/qwen3-tts-mlx-to-supertonic3/summary-short.mp4",
          title: "Qwen3-TTS 대신 Supertonic3를 고른 운영 기준",
          caption: "포스트 주제를 벗어나지 않는 1분 요약입니다.",
          subtitles:
            "/summary-videos/okayJing/voice/qwen3-tts-mlx-to-supertonic3/subtitles.srt",
        }}
      />,
    );

    const video = container.querySelector("video");
    expect(video).toHaveAccessibleName(
      "Qwen3-TTS 대신 Supertonic3를 고른 운영 기준",
    );
    expect(video).toHaveAttribute(
      "src",
      "/summary-videos/okayJing/voice/qwen3-tts-mlx-to-supertonic3/summary-short.mp4",
    );
    expect(screen.getByText("요약 영상 보기")).toBeInTheDocument();
    expect(
      screen.getByText("포스트 주제를 벗어나지 않는 1분 요약입니다."),
    ).toBeInTheDocument();
    expect(video?.querySelector("track")).toHaveAttribute(
      "src",
      "/summary-videos/okayJing/voice/qwen3-tts-mlx-to-supertonic3/subtitles.vtt",
    );
  });

  it("uses fallback copy and omits captions when optional metadata is missing", () => {
    const { container } = render(
      <SummaryVideo
        title="요약 영상 파이프라인"
        video={{
          src: "/summary-videos/SEOJing/summary-video-pipeline/summary-short.mp4",
        }}
      />,
    );

    const video = container.querySelector("video");
    expect(video).toHaveAccessibleName("요약 영상 파이프라인 요약 영상");
    expect(video?.querySelector("track")).not.toBeInTheDocument();
    expect(video).toHaveAttribute("preload", "none");
    expect(container.querySelector("details")).not.toHaveAttribute("open");
  });

  it.each([
    ["https://example.com/ko.vtt?rev=1", true],
    ["/legacy.srt", false],
  ] as const)("handles a custom subtitle source %s", (subtitles, supported) => {
    const { container } = render(
      <SummaryVideo title="세션" video={{ src: "/post.mp4", subtitles }} />,
    );
    if (supported)
      expect(container.querySelector("track")).toHaveAttribute(
        "src",
        subtitles,
      );
    else
      expect(container.querySelector("a[download]")).toHaveAttribute(
        "href",
        subtitles,
      );
  });
});
