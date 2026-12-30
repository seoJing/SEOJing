import type { ContentSummaryVideo } from "@app/utils";

interface SummaryVideoProps {
  video?: ContentSummaryVideo;
  title: string;
}

// Preserve the original CMS URLs and serve browser-compatible captions for the two local films.
const convertedTracks = new Set([
  "/summary-videos/SEOJing/summary-video-pipeline/subtitles.srt",
  "/summary-videos/okayJing/voice/qwen3-tts-mlx-to-supertonic3/subtitles.srt",
]);

export function SummaryVideo({ video, title }: SummaryVideoProps) {
  if (!video?.src) return null;
  const label = video.title || title + " 요약 영상";
  const subtitles =
    video.subtitles && convertedTracks.has(video.subtitles)
      ? video.subtitles.replace(/\.srt$/, ".vtt")
      : video.subtitles;
  const track =
    subtitles && /\.vtt(?:$|[?#])/i.test(subtitles) ? subtitles : undefined;
  return (
    <details className="journal-video">
      <summary>요약 영상 보기</summary>
      {video.caption && <p>{video.caption}</p>}
      <video
        src={video.src}
        poster={video.poster}
        controls
        playsInline
        preload="none"
        aria-label={label}
        crossOrigin={
          track && /^https?:\/\//i.test(track) ? "anonymous" : undefined
        }
      >
        {track && (
          <track
            kind="captions"
            src={track}
            srcLang="ko"
            label="한국어 자막"
            default
          />
        )}
      </video>
      {subtitles && !track && (
        <a href={subtitles} download>
          한국어 자막 내려받기
        </a>
      )}
    </details>
  );
}
