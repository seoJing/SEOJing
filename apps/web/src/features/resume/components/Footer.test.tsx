import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { footerCta } from "@/features/resume/content/site";
import { Footer } from "./Footer";

vi.mock("@app/design-system/motion/gsap", () => ({
  prefersReducedMotion: () => true,
  useGSAP: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn() }),
}));

it.each([
  ["n1", true],
  ["unknown", false],
  ["constructor", false],
])("only applies known footer chip colors (%s)", (tone, colored) => {
  const chip = footerCta.chips[0]!;
  const original = chip.tone;
  chip.tone = tone;
  try {
    render(<Footer />);
    const element = screen.getByText(chip.ko).closest("div");
    expect(element).not.toBeNull();
    expect(element?.className).not.toMatch(/\b(?:undefined|function)\b/);
    if (colored) expect(element).toHaveClass("hover:bg-note-1");
    else expect(element?.className).not.toMatch(/hover:bg-note-/);
  } finally {
    chip.tone = original;
  }
});
