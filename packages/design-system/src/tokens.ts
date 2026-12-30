export const seojingPalette = {
  lemonIcing: "#f6ebc8",
  nimbusCloud: "#d5d5d8",
  raindropsOnRoses: "#ebd8dc",
  cloudDancer: "#f0eee9",
  iceMelt: "#d3e4f1",
  peachDust: "#f0d8cc",
  almostAqua: "#cad3c1",
  orchidTint: "#dbd2db",
  paperLight: "#f0eee9",
  paperSurface: "#fffdf8",
  paperRaised: "#fbf6ea",
  paperDark: "#1a1916",
  ink: "#25231f",
  inkMuted: "#625d54",
  body: "#393732",
  page: "#fffefa",
  line: "rgb(74 68 56 / 18%)",
  lineSoft: "rgb(74 68 56 / 10%)",
  primary: "#a23b08",
  accent: "#e5242f",
  highlight: "#ff6126",
  note1: "oklch(0.93 0.07 75)",
  note2: "oklch(0.88 0.11 68)",
  note3: "oklch(0.82 0.15 60)",
  note4: "oklch(0.76 0.17 54)",
  note5: "oklch(0.7 0.18 48)",
  anchor: "#2f4f64",
  success: "#3d6747",
  warning: "#805325",
  danger: "#9d4d55",
  code: "#1f211d",
  codeInk: "#e8e4d9",
  codeMuted: "#d8d1c5",
  codeAdded: "#c7e1ca",
  codeRemoved: "#f1c2c5",
  codeMeta: "#b7cfe0",
} as const;

export const seojingTypography = {
  body: '"A2z", Arial, Helvetica, sans-serif',
  heading: '"Paperlogy", Arial, Helvetica, sans-serif',
  mono: 'var(--font-geist-mono, "Geist Mono"), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
} as const;

export const seojingRadii = {
  xs: "8px",
  sm: "12px",
  md: "16px",
  lg: "22px",
  xl: "28px",
  full: "999px",
} as const;

export const seojingSpacing = {
  0: "0px",
  0.5: "2px",
  1: "4px",
  1.5: "6px",
  2: "8px",
  2.5: "10px",
  3: "12px",
  4: "16px",
  5: "20px",
  6: "24px",
  8: "32px",
  10: "40px",
  12: "48px",
  16: "64px",
} as const;

export const seojingShadows = {
  sm: "0 8px 24px rgba(47, 40, 28, 0.08)",
  md: "0 18px 56px rgba(47, 40, 28, 0.12)",
  lg: "0 28px 88px rgba(47, 40, 28, 0.16)",
} as const;

export const seojingDarkPalette = {
  ink: "#f3efe6",
  inkMuted: "#bcb7ac",
  body: "#dedad0",
  page: "#1a1916",
  paperLight: "#1a1916",
  paperSurface: "#24221e",
  paperRaised: "#302e28",
  line: "rgb(246 237 220 / 22%)",
  lineSoft: "rgb(246 237 220 / 13%)",
  anchor: "#a8d3ed",
  primary: "#ffab73",
  accent: "#ff726d",
  highlight: "#ff864d",
  success: "#a8d5ae",
  warning: "#f2c592",
  danger: "#ffaaa7",
} as const satisfies Partial<Record<keyof typeof seojingPalette, string>>;

export const seojingReading = {
  measure: "44rem",
  body: "1.125rem",
  mobile: "1.0625rem",
  leading: "1.85",
  title: "clamp(1.75rem, 4vw, 2.75rem)",
  section: "clamp(1.375rem, 3vw, 1.75rem)",
  gutter: "clamp(1.25rem, 4vw, 3rem)",
  width: "68rem",
  header: "4.25rem",
} as const;

export const seojingTokens = {
  darkColors: seojingDarkPalette,
  reading: seojingReading,
  control: { sm: "36px", md: "44px", lg: "50px" },
  colors: seojingPalette,
  typography: seojingTypography,
  radii: seojingRadii,
  spacing: seojingSpacing,
  shadows: seojingShadows,
} as const;

export type SeojingTokens = typeof seojingTokens;

export function cssTokenName(group: string, key: string | number) {
  const name = String(key)
    .replace(/([a-z])([A-Z0-9])/g, "$1-$2")
    .replace(".", "-")
    .toLowerCase();
  return "--sj-" + group + "-" + name;
}

function variables(prefix: string, values: Readonly<Record<string, string>>) {
  return Object.entries(values)
    .map(([key, value]) => {
      return "  " + cssTokenName(prefix, key) + ": " + value + ";";
    })
    .join("\n");
}

export function tokenStylesheet() {
  const tokens = seojingTokens;
  return `/* Generated from tokens.ts with pnpm tokens. */
:root,
[data-sj-theme="light"] {
${variables("color", tokens.colors)}
${variables("font", tokens.typography)}
${variables("radius", tokens.radii)}
${variables("space", tokens.spacing)}
${variables("shadow", tokens.shadows)}
${variables("control-height", tokens.control)}
${variables("reading", tokens.reading)}
}

.dark:not([data-sj-theme="light"]),
[data-sj-theme="dark"] {
${variables("color", tokens.darkColors)}
}
`;
}
