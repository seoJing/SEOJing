import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useArticleAnalytics } from "./useArticleAnalytics";

class MockIntersectionObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
}

function AnalyticsHarness() {
  useArticleAnalytics({ slug: "study/backend/day1", title: "Day 1" });
  return (
    <div className="journal-reader">
      <nav>
        <button data-toc-target="요청-흐름-0">목차 항목</button>
      </nav>
      <article data-article-content>
        <h2 id="요청-흐름-0">요청 흐름</h2>
        <p>본문</p>
        <pre data-code-block>confidential code</pre>
      </article>
    </div>
  );
}

describe("CMS article analytics", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 204 })),
    );
    Object.defineProperty(window.navigator, "sendBeacon", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => ({ matches: false })),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.sessionStorage.clear();
  });

  it("measures a jump from the adjacent outline and a copy without the code text", async () => {
    render(<AnalyticsHarness />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    vi.mocked(fetch).mockClear();
    fireEvent.click(screen.getByRole("button"));
    fireEvent(
      screen.getByText("confidential code"),
      new CustomEvent("seojing:code-copy", {
        bubbles: true,
        detail: { language: "ts", copiedChars: 120 },
      }),
    );
    const events = vi
      .mocked(fetch)
      .mock.calls.flatMap(([, init]) => JSON.parse(String(init?.body)).events);
    expect(events).toContainEqual(
      expect.objectContaining({
        event_type: "toc_interaction",
        content: expect.objectContaining({
          content_slug: "study/backend/day1",
          section_heading: "요청 흐름",
        }),
        event: { action: "jump", target_section_id: "요청-흐름-0" },
      }),
    );
    expect(events).toContainEqual(
      expect.objectContaining({
        event_type: "code_copy",
        event: expect.objectContaining({
          language: "ts",
          block_id: "code_study_backend_day1_1",
        }),
      }),
    );
    expect(JSON.stringify(events)).not.toContain("confidential code");
  });

  it("does not subscribe to the retired question and speech players", async () => {
    render(<AnalyticsHarness />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    vi.mocked(fetch).mockClear();
    window.dispatchEvent(
      new CustomEvent("seojing:tts-interaction", {
        detail: { action: "play" },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("seojing:qa-interaction", {
        detail: { action: "answer_shown", question_length_bucket: "1-40" },
      }),
    );
    expect(fetch).not.toHaveBeenCalled();
  });
});
