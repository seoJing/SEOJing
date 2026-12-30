"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  ButtonLink,
  CopyButton,
  Input,
  Textarea,
} from "@app/design-system";
import {
  briefCaptions,
  briefPrompt,
  formatScript,
  parseScript,
  createBrief,
  duration,
  sceneAt,
  type BriefScene,
  type BriefSource,
} from "./brief";
import { downloadText } from "@/shared/lib/download-text";
import { loadPaperFonts } from "@/shared/lib/paper-canvas";
import { drawBrief } from "./paint";
import "./studio.css";

export function VideoStudio({
  disabled = false,
  ...source
}: BriefSource & { disabled?: boolean }) {
  const [scenes, setScenes] = useState<BriefScene[]>([]);
  const [selected, setSelected] = useState(0);
  const [seconds, setSeconds] = useState<number>();
  const [error, setError] = useState("");
  const [watching, setWatching] = useState(false);
  const [output, setOutput] = useState<{ url: string; extension: string }>();
  const ref = useRef<HTMLCanvasElement>(null);
  const job = useRef<AbortController | null>(null);
  const busy = seconds !== undefined;
  const supported =
    typeof VideoEncoder === "function" && typeof VideoFrame === "function";
  const current = scenes[selected];
  const total = scenes.reduce((sum, scene) => sum + duration(scene), 0);
  const name = (source.slug.split("/").at(-1) || "paper") + "-brief";
  const invalid = scenes.some((scene) => !scene.title.trim());

  useEffect(() => () => job.current?.abort(), []);
  useEffect(
    () => () => {
      if (output) URL.revokeObjectURL(output.url);
    },
    [output],
  );
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !scenes.length || busy) return;
    let cancelled = false;
    loadPaperFonts()
      .then(() => {
        if (!cancelled) drawBrief(canvas, scenes, selected, 0);
      })
      .catch(() => {
        if (!cancelled) setError("미리보기를 표시할 수 없습니다.");
      });
    return () => {
      cancelled = true;
    };
  }, [busy, scenes, selected]);

  function replaceScenes(next: BriefScene[]) {
    setScenes(next);
    setSelected(0);
    setError("");
    setOutput(undefined);
  }
  function edit(patch: Partial<BriefScene>) {
    setScenes(
      scenes.map((scene, i) =>
        i === selected ? { ...scene, ...patch } : scene,
      ),
    );
    setOutput(undefined);
  }
  async function renderVideo() {
    const canvas = ref.current;
    if (!canvas || job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setError("");
    setOutput(undefined);
    setSeconds(0);
    try {
      const { encodeBrief } = await import("./encoder");
      const file = await encodeBrief(
        canvas,
        scenes,
        controller.signal,
        setSeconds,
      );
      if (!controller.signal.aborted) {
        setSelected(0);
        setWatching(true);
        setOutput({
          url: URL.createObjectURL(file),
          extension: file.type.includes("mp4") ? ".mp4" : ".webm",
        });
      }
    } catch (err) {
      setError(
        controller.signal.aborted
          ? "영상 만들기를 취소했어요."
          : err instanceof DOMException && err.name === "NotSupportedError"
            ? "이 브라우저에서 영상 코덱을 지원하지 않습니다. 원고와 자막은 저장할 수 있어요."
            : "영상을 만들 수 없습니다. 다시 시도하거나 원고와 자막을 저장하세요.",
      );
    } finally {
      job.current = null;
      setSeconds(undefined);
    }
  }

  return (
    <div className="video-studio">
      <h3>요약 영상 만들기</h3>
      <p>
        제목과 소개, 소제목 아래의 문장을 최대 네 장면으로 뽑습니다. 저장 전에
        각 장면을 편집할 수 있어요. 영상과 자막은 이 기기에서 만들어집니다.
      </p>
      <Button
        disabled={disabled || busy || !source.title.trim()}
        onClick={() => replaceScenes(createBrief(source))}
      >
        {current ? "현재 글로 장면 다시 만들기" : "글에서 장면 가져오기"}
      </Button>
      {!source.title.trim() && <p>먼저 글 제목을 입력해 주세요.</p>}
      {current && (
        <div className="video-studio__work">
          <canvas
            hidden={!!output && watching}
            ref={ref}
            width={720}
            height={1280}
            aria-label="세로형 요약 영상 미리보기"
            role="img"
          />
          {output && watching && (
            <video
              controls
              muted
              playsInline
              preload="metadata"
              aria-label="완성한 요약 영상"
              src={output.url}
              onLoadedMetadata={(event) => {
                if (selected)
                  event.currentTarget.currentTime = scenes
                    .slice(0, selected)
                    .reduce((sum, scene) => sum + duration(scene), 0);
              }}
              onTimeUpdate={(event) => {
                const active = sceneAt(scenes, event.currentTarget.currentTime);
                if (active !== selected) setSelected(active);
              }}
              width={720}
              height={1280}
            >
              <track
                kind="captions"
                label="한국어"
                srcLang="ko"
                src={
                  "data:text/vtt;charset=utf-8," +
                  encodeURIComponent(briefCaptions(scenes))
                }
              />
            </video>
          )}
          <div>
            <fieldset disabled={busy || disabled}>
              <legend>장면 선택</legend>
              <div className="video-studio__actions">
                {scenes.map((_, i) => (
                  <Button
                    key={i}
                    variant={i === selected ? "primary" : "outline"}
                    aria-pressed={i === selected}
                    onClick={() => {
                      setWatching(false);
                      setSelected(i);
                    }}
                  >
                    {i + 1}장
                  </Button>
                ))}
              </div>
              <Input
                label="장면 제목"
                maxLength={60}
                value={current.title}
                error={current.title.trim() ? undefined : "제목이 필요합니다."}
                onChange={(e) => edit({ title: e.target.value })}
              />
              <Textarea
                label="장면 설명"
                maxLength={100}
                value={current.body}
                rows={3}
                onChange={(e) => edit({ body: e.target.value })}
              />
            </fieldset>
            <p>720 × 1280 · 무음 · {total}초</p>
            <div className="video-studio__actions">
              {busy ? (
                <Button variant="danger" onClick={() => job.current?.abort()}>
                  생성 취소
                </Button>
              ) : supported ? (
                <Button
                  variant="primary"
                  disabled={disabled || invalid}
                  onClick={() => void renderVideo()}
                >
                  영상 만들기
                </Button>
              ) : (
                <p>이 브라우저에서는 자막과 원고만 저장할 수 있어요.</p>
              )}
              <Button
                disabled={disabled || busy || invalid}
                onClick={() =>
                  downloadText(briefCaptions(scenes), name + ".vtt", "text/vtt")
                }
              >
                자막 저장
              </Button>
              <CopyButton disabled={invalid} value={formatScript(scenes)}>
                원고 복사
              </CopyButton>
            </div>
            <ScriptEditor
              disabled={busy || disabled}
              source={source}
              onApply={replaceScenes}
            />
            {busy && (
              <>
                <progress
                  max={total}
                  value={seconds}
                  aria-label="영상 만드는 중"
                />
                <p>생성 중입니다. 완료될 때까지 이 탭을 열어 두세요.</p>
              </>
            )}
            {output && (
              <div className="video-studio__actions">
                <span role="status">영상이 완성됐어요.</span>
                <Button
                  variant="outline"
                  onClick={() => setWatching(!watching)}
                >
                  {watching ? "장면 보기" : "완성본 보기"}
                </Button>
                <ButtonLink
                  href={output.url}
                  download={name + output.extension}
                >
                  영상 내려받기 ({output.extension})
                </ButtonLink>
              </div>
            )}
          </div>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

function ScriptEditor({
  source,
  disabled,
  onApply,
}: {
  source: BriefSource;
  disabled: boolean;
  onApply: (scenes: BriefScene[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDetailsElement>(null);
  const { slug, title, description, document } = source;
  const prompt = useMemo(
    () => (open ? briefPrompt({ slug, title, description, document }) : ""),
    [open, slug, title, description, document],
  );
  function apply() {
    try {
      onApply(parseScript(draft));
      setDraft("");
      setError("");
      ref.current!.open = false;
      ref.current?.querySelector("summary")?.focus();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "원고를 확인해 주세요.",
      );
    }
  }
  return (
    <details
      className="video-script"
      ref={ref}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>원고 붙여넣기와 AI 편집 요청</summary>
      {open && (
        <>
          <p>
            직접 쓴 원고나 모델로 다듬은 원고를 넣을 수 있어요. 편집 요청에는 글
            제목과 소개, 본문 발췌가 포함됩니다. 공유할 내용을 먼저 확인해
            주세요.
          </p>
          <details>
            <summary>복사할 내용 확인</summary>
            <pre>{prompt}</pre>
          </details>
          <CopyButton disabled={disabled} value={prompt}>
            AI 편집 요청 복사
          </CopyButton>
          <Textarea
            label="새 원고"
            rows={6}
            maxLength={1600}
            disabled={disabled}
            error={error}
            description="첫 줄은 제목, 다음 줄은 설명입니다. 빈 줄로 장면을 구분해 주세요. 최대 4장까지 넣을 수 있어요."
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setError("");
            }}
          />
          <Button
            disabled={disabled || !draft.trim()}
            variant="outline"
            onClick={apply}
          >
            장면 전체 바꾸기
          </Button>
        </>
      )}
    </details>
  );
}
