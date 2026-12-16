import { fmt, ui } from "@/features/resume/content/site";

const TONES = [
  "bg-note-1 resume-dark:bg-note-1/15",
  "bg-note-2 resume-dark:bg-note-2/15",
  "bg-note-3 resume-dark:bg-note-3/15",
  "bg-note-4 resume-dark:bg-note-4/15",
  "bg-note-5 resume-dark:bg-note-5/15",
] as const;

/**
 * 이미지 자리. 나중에 실제 이미지를 넣으면 이 컴포넌트를 `next/image`로 바꾸면 됩니다.
 * tone 인덱스에 따라 팬톤 파스텔 색이 깔립니다.
 */
export function Placeholder({
  label,
  tone = 0,
  className = "",
}: {
  label: string;
  tone?: number;
  className?: string;
}) {
  const toneClass = TONES[tone % TONES.length] ?? TONES[0];
  return (
    <div
      role="img"
      aria-label={fmt(ui.placeholder.aria, { label })}
      className={`flex h-full w-full flex-col justify-between border border-dashed border-app-fg/20 p-4 text-app-fg/55 ${toneClass} ${className}`}
    >
      <span className="font-mono text-[11px] tracking-[0.18em] uppercase">
        {ui.placeholder.slot}
      </span>
      <span className="font-heading text-base font-semibold">{label}</span>
    </div>
  );
}
