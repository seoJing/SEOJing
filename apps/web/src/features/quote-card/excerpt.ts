export interface Excerpt {
  text: string;
  heading?: string;
}
const skip =
  "[hidden],[aria-hidden=true],button,pre,table,[data-block-type=quiz],[data-article-quiz]";
const limit = 180;

function readable(text: string) {
  const value = text.replace(/\s+/g, " ").trim();
  return Array.from(value).length <= limit
    ? value
    : Array.from(value)
        .slice(0, limit - 1)
        .join("")
        .trimEnd() + "…";
}

function precedingHeading(node: Node, article: Element) {
  let heading: string | undefined;
  for (const h of article.querySelectorAll("h1[id],h2[id],h3[id]")) {
    if (
      !h.contains(node) &&
      !(h.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)
    )
      break;
    heading = h.id;
  }
  return heading;
}

/** Only accept a selection contained in this public article, never an input, quiz or code block. */
export function selectedExcerpt(
  article: Element,
  selection: Selection | null,
): Excerpt | undefined {
  if (!selection || selection.isCollapsed || selection.rangeCount !== 1) return;
  const range = selection.getRangeAt(0);
  if (!article.contains(range.commonAncestorContainer)) return;
  for (const element of article.querySelectorAll(skip))
    if (range.intersectsNode(element)) return;
  const text = readable(selection.toString());
  if (!text) return;
  return { text, heading: precedingHeading(range.startContainer, article) };
}

/** Keyboard and touch users can also browse evenly spaced original sentences without selecting text. */
export function articleExcerpts(article: Element, selection?: Excerpt) {
  const options: Excerpt[] = [];
  const sentences =
    typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter("ko", { granularity: "sentence" })
      : null;
  const paragraphs = [...article.querySelectorAll("p")].filter(
    (p) => !p.closest(skip) && p.textContent.trim(),
  );
  let heading: string | undefined;
  for (const element of article.querySelectorAll("h1[id],h2[id],h3[id],p")) {
    if (element.closest(skip)) continue;
    if (element.tagName !== "P") {
      heading = element.id;
      continue;
    }
    const value = element.textContent.trim().replace(/\s+/g, " ");
    const parts = sentences
      ? Array.from(sentences.segment(value), (part) => part.segment.trim())
      : [value];
    const text = parts.find(
      (part) => part.length >= 16 && part.length <= limit,
    );
    if (text && text !== selection?.text) options.push({ text, heading });
  }
  if (!options.length && !selection && paragraphs[0]) {
    const first = paragraphs[0];
    options.push({
      text: readable(first.textContent),
      heading: precedingHeading(first, article),
    });
  }
  const choices =
    options.length <= 9
      ? options
      : Array.from(
          { length: 9 },
          (_, i) => options[Math.round(((options.length - 1) * i) / 8)]!,
        );
  return selection ? [selection, ...choices] : choices;
}
