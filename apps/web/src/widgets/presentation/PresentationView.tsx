"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  CodeViewer,
  FullscreenDialog,
  IconAction,
  PrintCover,
  ReadingProgress,
  SegmentedControl,
} from "@app/design-system";
import {
  IoChevronBack,
  IoChevronForward,
  IoClose,
  IoOptionsOutline,
  IoCheckmark,
} from "react-icons/io5";
import {
  extractSlides,
  extractSlideOutlineFromSlides,
  getFillRatio,
} from "./presentation.utils";
import "./presentation.css";

interface PresentationViewProps {
  articleRef: RefObject<HTMLElement | null>;
  slug: string;
  title: string;
  cover?: string;
  onClose: () => void;
}

const typeSizes = [
  { id: "small", label: "작게" },
  { id: "normal", label: "기본" },
  { id: "large", label: "크게" },
] as const;
const densities = [
  { id: "low", label: "적게" },
  { id: "auto", label: "자동" },
  { id: "high", label: "많이" },
] as const;
const slideClass = "sj-prose journal-slide";
type Code = { language: string; text: string };
type Deck = { slides: HTMLDivElement[]; page: number; fontSize: number };
const empty: Deck = { slides: [], page: 0, fontSize: 18 };

function paginate(old: Deck, slides: HTMLDivElement[], fontSize: number): Deck {
  const source =
    old.slides[old.page - 1]?.firstElementChild?.getAttribute(
      "data-slide-source",
    );
  const matched =
    source == null
      ? -1
      : slides.findIndex((slide) =>
          Array.from(slide.children).some(
            (child) => child.getAttribute("data-slide-source") === source,
          ),
        );
  const page = matched >= 0 ? matched + 1 : Math.min(old.page, slides.length);
  return { slides, page, fontSize };
}

export function PresentationView({
  articleRef,
  slug,
  title,
  cover,
  onClose,
}: PresentationViewProps) {
  const stage = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const settings = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const [size, setSize] = useState<(typeof typeSizes)[number]["id"]>("normal");
  const [density, setDensity] =
    useState<(typeof densities)[number]["id"]>("auto");
  const [deck, setDeck] = useState(empty);
  const [code, setCode] = useState<Code>();
  const [options, setOptions] = useState(false);
  const { page, slides, fontSize } = deck;
  const outline = useMemo(
    () => extractSlideOutlineFromSlides(slides),
    [slides],
  );
  const slide = slides[page - 1];
  const count = slides.length + 1;

  useEffect(() => {
    const article = articleRef.current;
    const area = stage.current;
    if (!article || !area) return;
    if (
      !area.closest("dialog")?.contains(document.activeElement) ||
      document.activeElement === area.closest("dialog")?.querySelector("button")
    )
      area.focus({ preventScroll: true });
    const source =
      article.querySelector<HTMLElement>("[data-presentation-content]") ??
      article;
    let frame = 0;
    let stopped = false;
    function reflow() {
      if (stopped) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const width = area!.clientWidth;
        const height = area!.clientHeight;
        const ratio =
          density === "auto"
            ? getFillRatio(height)
            : density === "low"
              ? 0.5
              : 0.93;
        const fontSize =
          Math.max(17, Math.min(32, width / 31)) *
          { small: 0.86, normal: 1, large: 1.22 }[size];
        const slides = extractSlides(
          source,
          Math.max(100, height * ratio),
          width,
          {
            fontSize: fontSize + "px",
            slideClassName: slideClass,
            chapterLevels: [1, 2, 3, 4],
          },
        );
        setDeck((old) => paginate(old, slides, fontSize));
      });
    }
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(reflow);
    observer?.observe(area);
    window.addEventListener("resize", reflow);
    if (document.fonts?.status === "loading")
      void document.fonts.ready.then(reflow);
    reflow();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", reflow);
    };
  }, [articleRef, size, density]);

  // Cloned article nodes belong only to the slide container. The cover is a
  // separate keyed subtree managed by React, including its SVG definitions.
  useLayoutEffect(() => {
    const container = body.current;
    if (container && slide)
      container.replaceChildren(
        ...Array.from(slide.childNodes, (node) => node.cloneNode(true)),
      );
    if (stage.current) stage.current.scrollTop = 0;
  }, [slide]);

  function jump(index: number) {
    setOptions(false);
    setDeck((old) => ({
      ...old,
      page: Math.max(0, Math.min(index, old.slides.length)),
    }));
  }
  function next() {
    if (page === count - 1) onClose();
    else jump(page + 1);
  }
  function dismiss() {
    if (code) setCode(undefined);
    else if (options) setOptions(false);
    else onClose();
  }

  return (
    <FullscreenDialog
      label="프레젠테이션"
      className="journal-deck"
      onDismiss={dismiss}
      onPointerDown={(e) => {
        if (options && !settings.current?.contains(e.target as Node))
          setOptions(false);
      }}
      onKeyDown={(e) => {
        if (
          code ||
          e.defaultPrevented ||
          e.altKey ||
          e.metaKey ||
          e.ctrlKey ||
          e.nativeEvent.isComposing
        )
          return;
        const target = e.target as Element;
        if (
          target.closest(
            "select,input,textarea,[data-code-block],.article-table-scroll",
          )
        )
          return;
        if (
          e.key === "ArrowRight" ||
          e.key === "PageDown" ||
          (e.key === " " && !target.closest("button,a"))
        )
          next();
        else if (e.key === "ArrowLeft" || e.key === "PageUp") jump(page - 1);
        else if (e.key === "Home") jump(0);
        else if (e.key === "End") jump(count - 1);
        else return;
        e.preventDefault();
      }}
    >
      <header>
        <strong>SEO Jing</strong>
        <span>{title}</span>
        <IconAction label="프레젠테이션 종료" onClick={onClose}>
          <IoClose />
        </IconAction>
      </header>
      <div
        ref={stage}
        className="journal-deck__stage"
        tabIndex={0}
        role="region"
        aria-label="슬라이드 본문"
        onTouchStart={(e) => {
          const touch = e.touches[0];
          swipe.current =
            touch &&
            e.touches.length === 1 &&
            !(e.target as Element).closest("a,button,pre,.article-table-scroll")
              ? { x: touch.clientX, y: touch.clientY }
              : null;
        }}
        onTouchEnd={(e) => {
          const from = swipe.current;
          swipe.current = null;
          const end = e.changedTouches[0];
          if (!from || !end || e.touches.length) return;
          const dx = end.clientX - from.x;
          if (Math.abs(dx) > Math.max(54, Math.abs(end.clientY - from.y) * 1.6))
            jump(page + (dx < 0 ? 1 : -1));
        }}
        onClick={(e) => {
          const button = (e.target as Element).closest<HTMLElement>(
            "[data-presentation-code-fullscreen]",
          );
          if (!button) return;
          button.focus({ preventScroll: true });
          setCode({
            language: button.dataset.codeLanguage ?? "",
            text: button.dataset.codeText ?? "",
          });
        }}
      >
        {page === 0 ? (
          <div key="cover" className="journal-deck__title">
            {cover ? (
              <img src={cover} alt="" width="1200" height="800" />
            ) : (
              <PrintCover seed={"/blog/" + slug} />
            )}
            <div>
              <p>SEO Jing · Tech Blog</p>
              <h2>{title}</h2>
            </div>
          </div>
        ) : (
          <div
            key="slide"
            ref={body}
            className={slideClass}
            style={{ fontSize }}
          />
        )}
      </div>
      <footer>
        <ReadingProgress
          label="발표 진행률"
          value={((page + 1) / count) * 100}
        />
        <div className="journal-deck__options" ref={settings}>
          <IconAction
            label="발표 설정"
            aria-expanded={options}
            onClick={() => setOptions(!options)}
          >
            <IoOptionsOutline />
          </IconAction>
          {options && (
            <div>
              <p>글자 크기</p>
              <SegmentedControl
                value={size}
                options={typeSizes}
                onChange={setSize}
                label="발표 글자 크기"
              />
              <p>한 장에 담을 내용</p>
              <SegmentedControl
                value={density}
                options={densities}
                onChange={setDensity}
                label="슬라이드 분량"
              />
            </div>
          )}
        </div>
        <div className="journal-deck__nav">
          <IconAction
            label="이전 슬라이드"
            disabled={!page}
            onClick={() => jump(page - 1)}
          >
            <IoChevronBack />
          </IconAction>
          <span role="status" aria-atomic="true">
            {page + 1} / {count}
          </span>
          <IconAction
            label={page === count - 1 ? "발표 마치기" : "다음 슬라이드"}
            onClick={next}
          >
            {page === count - 1 ? <IoCheckmark /> : <IoChevronForward />}
          </IconAction>
        </div>
        <label>
          이동 ▾
          <select
            aria-label="슬라이드 선택"
            value={page}
            onChange={(e) => jump(Number(e.target.value))}
          >
            <option value={0}>1. 표지</option>
            {outline.map((item, i) => (
              <option key={item.id} value={i + 1}>
                {i + 2}. {item.title.slice(0, 60)}
              </option>
            ))}
          </select>
        </label>
      </footer>
      {code && (
        <CodeViewer
          language={code.language}
          text={code.text}
          onClose={() => setCode(undefined)}
        >
          <code>{code.text}</code>
        </CodeViewer>
      )}
    </FullscreenDialog>
  );
}
