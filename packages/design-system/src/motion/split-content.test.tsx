import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ScrubText } from "./ScrubText";
import { SplitReveal } from "./SplitReveal";

vi.mock("./gsap", async () => {
  const { useLayoutEffect } = await import("react");
  return {
    prefersReducedMotion: () => false,
    useGSAP: (effect: () => void) => useLayoutEffect(effect, [effect]),
    SplitText: {
      create: (element: HTMLElement) => {
        const span = document.createElement("span");
        span.textContent = element.textContent;
        element.replaceChildren(span);
        return { chars: [span] };
      },
    },
    gsap: { set: vi.fn(), timeline: () => ({ to: vi.fn() }) },
  };
});

afterEach(cleanup);

it.each([ScrubText, SplitReveal])(
  "replaces the split subtree when the content changes",
  (Text) => {
    const { container, rerender } = render(
      <Text contentKey="first">
        <em>First</em>
      </Text>,
    );
    const old = container.firstElementChild;
    expect(old?.firstElementChild?.tagName).toBe("SPAN");
    rerender(
      <Text contentKey="second">
        <em>Second</em>
      </Text>,
    );
    expect(container.firstElementChild).not.toBe(old);
    expect(container.firstElementChild?.firstElementChild?.textContent).toBe(
      "Second",
    );
  },
);
