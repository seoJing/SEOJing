export const readingSizes = [
  { id: "small", label: "작게" },
  { id: "normal", label: "기본" },
  { id: "large", label: "크게" },
] as const;
export type ReadingSize = (typeof readingSizes)[number]["id"];
