interface ReadingPosition {
  percent: number;
  heading?: string;
  bodyPercent: number;
}

type Listener = (position: ReadingPosition) => void;

const readers = new WeakMap<HTMLElement, ReturnType<typeof createReader>>();

function headerHeight() {
  return (
    document.querySelector(".journal-header")?.getBoundingClientRect().height ??
    0
  );
}

export function restoreProgress(article: HTMLElement) {
  const percent = Number(new URLSearchParams(location.search).get("resume"));
  if (location.hash || !(percent > 0 && percent < 100)) return;
  const top = headerHeight();
  const rect = article.getBoundingClientRect();
  window.scrollTo(
    0,
    window.scrollY +
      rect.top -
      top +
      (Math.max(0, rect.height - window.innerHeight + top) * percent) / 100,
  );
}

function activeHeading(headings: HTMLElement[], top: number) {
  const first = headings[0];
  if (!first) return;
  const scroller = document.scrollingElement ?? document.documentElement;
  const max = scroller.scrollHeight - scroller.clientHeight;
  if (max > 0 && max - scroller.scrollTop <= 1) return headings.at(-1)?.id;

  const line =
    (parseFloat(getComputedStyle(first).scrollMarginTop) || top + 90) + 2;
  // Headings are in document order inside the single reading column.
  let start = 0;
  let end = headings.length;
  while (start < end) {
    const mid = (start + end) >>> 1;
    if (headings[mid]!.getBoundingClientRect().top <= line) start = mid + 1;
    else end = mid;
  }
  return headings[start - 1]?.id;
}

function createReader(article: HTMLElement) {
  const listeners = new Set<Listener>();
  const body =
    article.querySelector<HTMLElement>("[data-article-content]") ?? article;
  const headings = Array.from(
    body.querySelectorAll<HTMLElement>(":is(h1,h2,h3)[id]"),
  );
  let frame = 0;
  let last: ReadingPosition | undefined;

  function measure() {
    frame = 0;
    const rect = article.getBoundingClientRect();
    const top = headerHeight();
    const remaining = rect.height - window.innerHeight + top;
    const percent =
      rect.bottom <= window.innerHeight + 1
        ? 100
        : remaining <= 0
          ? 0
          : Math.min(
              99,
              Math.max(0, Math.round(((top - rect.top) * 100) / remaining)),
            );
    // Retain the historical analytics definition, which excludes the byline.
    const prose = body === article ? rect : body.getBoundingClientRect();
    const bodyPercent = Math.min(
      100,
      Math.max(
        0,
        Math.round(
          (-prose.top / Math.max(1, prose.height - window.innerHeight)) * 100,
        ),
      ),
    );
    const heading = activeHeading(headings, top);
    if (
      last?.percent === percent &&
      last.heading === heading &&
      last.bodyPercent === bodyPercent
    )
      return;
    last = { percent, heading, bodyPercent };
    for (const listener of listeners) listener(last);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(measure);
  }
  const observer =
    typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(schedule);
  observer?.observe(article);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("hashchange", schedule);
  schedule();

  return (listener: Listener) => {
    listeners.add(listener);
    if (last) listener(last);
    return () => {
      listeners.delete(listener);
      if (listeners.size) return;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
      readers.delete(article);
    };
  };
}

/** One measurement per animation frame shared by the outline, toolbar and opt-in analytics. */
export function observeReadingPosition(
  article: HTMLElement,
  listener: Listener,
) {
  const subscribe = readers.get(article) ?? createReader(article);
  readers.set(article, subscribe);
  return subscribe(listener);
}
