// @vitest-environment node
import { runInNewContext } from "node:vm";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { IntroCurtain } from "./IntroCurtain";

vi.mock("@app/design-system/motion/gsap", () => ({ useGSAP: vi.fn() }));

it.each([
  { path: "/", reduced: false, played: false, show: true },
  { path: "/", reduced: false, played: true, show: false },
  { path: "/", reduced: true, played: false, show: false },
  { path: "/design-system", reduced: false, played: false, show: false },
  { path: "/", reduced: false, played: null, show: false },
])(
  "chooses pre-hydration visibility for $path, reduced=$reduced, played=$played",
  ({ path, reduced, played, show }) => {
    const html = renderToStaticMarkup(<IntroCurtain />);
    const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    expect(script).toBeTruthy();
    expect(html.indexOf("<script>")).toBeLessThan(
      html.indexOf("resume-intro-curtain"),
    );
    const add = vi.fn();
    // Run only the static SSR fixture, not external HTML or user input.
    runInNewContext(
      script!,
      {
        location: { pathname: path },
        matchMedia: () => ({ matches: reduced }),
        sessionStorage: {
          getItem: () => {
            if (played === null) throw new Error("Storage unavailable");
            return played ? "1" : null;
          },
        },
        document: { documentElement: { classList: { add } } },
      },
      { timeout: 1000, contextCodeGeneration: { strings: false, wasm: false } },
    );
    if (show)
      expect(add).toHaveBeenCalledExactlyOnceWith("resume-intro-pending");
    else expect(add).not.toHaveBeenCalled();
  },
);
