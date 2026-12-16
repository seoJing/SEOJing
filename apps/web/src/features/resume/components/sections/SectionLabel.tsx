export function SectionLabel({
  no,
  a,
  b,
}: {
  no: string;
  a: string;
  b: string;
}) {
  return (
    <div className="flex w-full items-center gap-4 font-mono text-xs tracking-[0.18em] text-app-fg/60 uppercase sm:text-sm">
      <span className="text-app-primary">{no}</span>
      <span>{a}</span>
      <span
        aria-hidden="true"
        className="flex-1 border-t border-dotted border-app-fg/30"
      />
      <span>{b}</span>
    </div>
  );
}
