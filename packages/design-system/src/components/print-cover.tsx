import { useId } from "react";

const inks = [
  ["#f4bb41", "#202e4b", "#fffae9"],
  ["#abd0ed", "#152c4c", "#fff9e9"],
  ["#f66b41", "#182946", "#fff9ed"],
  ["#a0d1b7", "#192e40", "#fffdf4"],
  ["#d0c6eb", "#23264c", "#fff9f0"],
  ["#fbcdba", "#302e41", "#fffcf2"],
] as const;

function BlockPrint({ variant }: { variant: number }) {
  switch (variant) {
    case 0:
      return (
        <>
          <path
            d="m142 149 91-30 67 35 67-35 91 30v143l-92-24-66 30-66-30-92 24Z"
            fill="currentColor"
          />
          <path d="m157 119 70-23 73 33 73-33 70 23v145l-70-22-73 30-73-30-70 22z" />
          <path
            d="M300 130v142m-74-170v140m147-140v140"
            stroke="currentColor"
            strokeWidth="6"
            fill="none"
          />
        </>
      );
    case 1:
      return (
        <>
          <path
            d="m140 240 159-83 161 83-161 82zM140 194l159-83 161 83-161 82z"
            stroke="currentColor"
            strokeWidth="9"
          />
          <path d="m140 148 159-83 161 83-161 82z" fill="currentColor" />
          <circle cx="299" cy="146" r="24" />
        </>
      );
    case 2:
      return (
        <>
          <g transform="rotate(-9 300 200)">
            <rect
              x="165"
              y="105"
              width="270"
              height="190"
              rx="16"
              stroke="currentColor"
              strokeWidth="10"
            />
            <path
              d="M165 146h270M268 175l-44 39 44 39m64-78 44 39-44 39m-21-82-22 84"
              stroke="currentColor"
              strokeWidth="12"
              fill="none"
            />
            <path
              stroke="currentColor"
              strokeDasharray="11 10"
              strokeWidth="11"
              d="M188 127h57"
            />
          </g>
        </>
      );
    case 3:
      return (
        <>
          <circle
            cx="258"
            cy="167"
            r="92"
            stroke="currentColor"
            strokeWidth="22"
          />
          <path
            d="m331 232 85 83"
            stroke="currentColor"
            strokeWidth="34"
            strokeLinecap="round"
          />
          <path
            d="m210 167 35 30 60-67"
            fill="none"
            stroke="currentColor"
            strokeWidth="16"
          />
        </>
      );
    default:
      return (
        <>
          <path
            d="M156 180c108 0 130-64 226-64m-226 64c108 0 130 104 226 104"
            stroke="currentColor"
            strokeWidth="15"
            fill="none"
          />
          <g stroke="currentColor" strokeWidth="14">
            <circle cx="157" cy="180" r="41" />
            <circle cx="400" cy="116" r="41" />
            <circle cx="400" cy="284" r="41" />
          </g>
        </>
      );
  }
}

/** Stable 3:2, text-free artwork. No user input becomes markup, an ID or a URL. */
export function PrintCover({ seed, label }: { seed: string; label?: string }) {
  const id = useId().replace(/[^a-z0-9_-]/gi, "");
  let hash = 2166136261;
  for (const char of seed.normalize("NFC"))
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  const [paper, ink, light] = inks[hash % inks.length]!;
  return (
    <svg
      viewBox="0 0 600 400"
      width="1200"
      height="800"
      xmlns="http://www.w3.org/2000/svg"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      fill={light}
      color={ink}
    >
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width="5" height="5">
          <circle cx="1" cy="1" r=".9" fill={ink} />
        </pattern>
      </defs>
      <path fill={paper} d="M0 0h600v400H0z" />
      <circle
        cx={hash % 2 ? 200 : 400}
        cy="200"
        r="160"
        fill={"url(#" + id + ")"}
        opacity=".6"
      />
      <BlockPrint variant={Math.floor(hash / inks.length) % 5} />
      <path d="m460 60 7 21 21 7-21 7-7 21-7-21-21-7 21-7zM99 242l5 15 15 5-15 5-5 15-5-15-15-5 15-5z" />
    </svg>
  );
}
