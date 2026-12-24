const TONES = [
  "bg-note-1 resume-dark:bg-note-1/15",
  "bg-note-2 resume-dark:bg-note-2/15",
  "bg-note-3 resume-dark:bg-note-3/15",
  "bg-note-4 resume-dark:bg-note-4/15",
  "bg-note-5 resume-dark:bg-note-5/15",
] as const;

export function Placeholder({
  label,
  cover,
  tone = 0,
}: {
  label: string;
  cover: [string, string];
  tone?: number;
}) {
  const toneClass = TONES[tone % TONES.length] ?? TONES[0];
  return (
    <div
      role="img"
      aria-label={`${label} · ${cover[0]} · ${cover[1]}`}
      className={`flex size-full flex-col justify-between p-[8%] [container-type:inline-size] ${toneClass}`}
    >
      <span className="border-b border-current/30 pb-[3cqw] font-mono text-[3.5cqw]">
        {label}
      </span>
      <div>
        <span className="block font-heading text-[15cqw] leading-tight font-extrabold tracking-tight">
          {cover[0]}
        </span>
        <span className="mt-[2cqw] block text-[4cqw] font-medium">
          {cover[1]}
        </span>
      </div>
    </div>
  );
}
