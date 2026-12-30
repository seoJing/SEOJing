import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  ButtonLink,
  CopyButton,
  Dialog,
  IconAction,
  Input,
  LinkStrip,
  PrintCover,
  Prose,
  ReadingHeader,
  ReadingProgress,
  SectionTabs,
  SegmentedControl,
  Select,
  SkillGrid,
  Story,
  Tag,
  Textarea,
  ThemeSwitch,
  Timeline,
  cssTokenName,
  seojingTokens,
} from "../index";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Paper / foundations", () => {
  it("uses the same public names for tokens and CSS declarations", () => {
    expect(cssTokenName("space", 0.5)).toBe("--sj-space-0-5");
    expect(cssTokenName("color", "note4")).toBe("--sj-color-note-4");
    expect(cssTokenName("color", "inkMuted")).toBe("--sj-color-ink-muted");
    expect(cssTokenName("control-height", "lg")).toBe("--sj-control-height-lg");
    expect(
      Object.keys(seojingTokens.darkColors).every(
        (key) => key in seojingTokens.colors,
      ),
    ).toBe(true);
  });
  it("associates labels, hints and errors without losing custom descriptions", () => {
    render(
      <>
        <p id="external">외부 안내</p>
        <Input
          aria-describedby="external"
          label="제목"
          description="글 목록에 표시합니다."
          error="필수입니다."
        />
        <Input label="소개" id="custom" />
        <Textarea label="본문" placeholder="본문 입력" />
        <Select label="분류" options={[{ value: "web", label: "웹" }]} />
      </>,
    );
    const title = screen.getByLabelText("제목");
    expect(title).toHaveAccessibleDescription(
      "외부 안내 글 목록에 표시합니다. 필수입니다.",
    );
    expect(title).toBeInvalid();
    expect(screen.getByLabelText("소개").id).toBe("custom");
    expect(screen.getByLabelText("본문")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByRole("combobox", { name: "분류" })).toHaveValue("web");
    expect(
      new Set(screen.getAllByRole("textbox").map((node) => node.id)).size,
    ).toBe(3);
  });
  it("names a dialog from its visible title and describes it separately", () => {
    render(
      <Dialog
        open
        title="변경사항"
        description="저장해 주세요."
        actions={<Button>저장</Button>}
      >
        이름을 바꿨어요.
      </Dialog>,
    );
    const dialog = screen.getByRole("dialog", { name: "변경사항" });
    expect(dialog).toHaveAccessibleDescription("저장해 주세요.");
    expect(screen.getByRole("button")).toHaveAttribute("type", "button");
  });
  it("provides a selectable fallback if the clipboard is unavailable", async () => {
    const writeText = vi
      .fn()
      .mockRejectedValueOnce(new Error("denied"))
      .mockResolvedValueOnce(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { rerender } = render(<CopyButton value="--sj-color-ink" />);
    fireEvent.click(screen.getByRole("button"));
    expect(await screen.findByLabelText("복사할 텍스트")).toHaveValue(
      "--sj-color-ink",
    );
    rerender(<CopyButton value="--sj-color-body" />);
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(screen.getByRole("button"));
    expect(await screen.findByText("복사했어요")).toBeVisible();
  });
});

describe("Paper / reading and portfolio", () => {
  it("separates a story link from its save action", () => {
    const save = vi.fn();
    const { container } = render(
      <Story
        variant="feature"
        title="실전 글"
        heading="h1"
        image={<PrintCover seed="글" />}
        description="소개"
        eyebrow="개발"
        href="/article"
        meta={<Tag>개발</Tag>}
        action={
          <IconAction label="저장" onClick={save}>
            ☆
          </IconAction>
        }
      />,
    );
    const link = screen.getByRole("link", { name: "실전 글" });
    const button = screen.getByRole("button", { name: "저장" });
    expect(link).toHaveAttribute("href", "/article");
    expect(link).not.toContainElement(button);
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    fireEvent.click(button);
    expect(save).toHaveBeenCalledOnce();
  });
  it("generates stable covers with unique pattern ids and preserves literal alt text", () => {
    const { container } = render(
      <>
        <PrintCover seed={"한글".normalize("NFD")} label="첫 번째" />
        <PrintCover seed="한글" label="두 번째" />
        {Array.from({ length: 18 }, (_, i) => (
          <PrintCover key={i} seed={"글 " + i} />
        ))}
      </>,
    );
    const first = screen.getByRole("img", { name: "첫 번째" });
    const second = screen.getByRole("img", { name: "두 번째" });
    expect(first.querySelector("path")?.getAttribute("fill")).toBe(
      second.querySelector("path")?.getAttribute("fill"),
    );
    const ids = [...container.querySelectorAll("pattern")].map((p) => p.id);
    expect(new Set(ids).size).toBe(20);
    expect(first.querySelector("circle[opacity]")).toHaveAttribute(
      "fill",
      "url(#" + ids[0] + ")",
    );
  });
  it("does not repeat the heading as its own description and clamps progress", () => {
    const { rerender } = render(
      <>
        <ReadingHeader
          title="제목"
          description="제목"
          eyebrow="메모"
          byline="작성자"
        />
        <Prose>
          <p>문장</p>
        </Prose>
        <ReadingProgress label="읽은 비율" value={120} />
      </>,
    );
    expect(screen.getAllByText("제목")).toHaveLength(1);
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "100");
    rerender(<ReadingProgress label="읽은 비율" value={-1} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "0");
  });
  it("changes tabs with wrapping, Home and End while keeping one tab stop", () => {
    function Group() {
      const [value, set] = useState("one");
      return (
        <SectionTabs
          label="카테고리"
          options={[
            { id: "one", label: "경력" },
            { id: "two", label: "활동" },
          ]}
          value={value}
          onChange={set}
          panelId="history"
        />
      );
    }
    render(<Group />);
    const first = screen.getByRole("tab", { name: "경력" });
    const last = screen.getByRole("tab", { name: "활동" });
    for (const key of ["ArrowLeft", "End", "ArrowRight"]) {
      first.focus();
      fireEvent.keyDown(first, { key });
      expect(last).toHaveFocus();
      expect(last.tabIndex).toBe(0);
      expect(first.tabIndex).toBe(-1);
      fireEvent.keyDown(last, { key: "Home" });
      expect(first).toHaveFocus();
    }
    fireEvent.click(last);
    expect(screen.getByRole("tab", { selected: true })).toBe(last);
    fireEvent.keyDown(last, { key: "Tab" });
    expect(last).toHaveAttribute("aria-controls", "history");
  });
  it("keeps page navigation, toggles and radio-like views distinct", () => {
    const change = vi.fn();
    render(
      <>
        <LinkStrip label="블로그">
          <a href="/posts" aria-current="page">
            글
          </a>
        </LinkStrip>
        <ThemeSwitch dark label="테마" onChange={change} />
        <SegmentedControl
          label="보기"
          options={[
            { id: "list", label: "목록" },
            { id: "card", label: "카드" },
          ]}
          value="list"
          onChange={change}
        />
      </>,
    );
    expect(screen.getByRole("link", { current: "page" })).toHaveAccessibleName(
      "글",
    );
    fireEvent.click(screen.getByRole("switch", { checked: true }));
    fireEvent.click(screen.getByRole("button", { pressed: false }));
    expect(change.mock.calls).toEqual([[false], ["card"]]);
  });
  it("makes portfolio skills accessible without visible captions", () => {
    render(
      <>
        <SkillGrid items={[{ name: "React", icon: <b>R</b> }]} />
        <Timeline
          entries={[
            {
              period: "2026",
              title: "개발",
              note: "활동",
              href: "https://example.org",
            },
            { period: "2025", title: "학습" },
          ]}
        />
        <ButtonLink href="/resume.pdf" download>
          이력서
        </ButtonLink>
      </>,
    );
    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.getByText("R").parentElement).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.getByRole("link", { name: "개발" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(screen.getByRole("link", { name: "이력서" })).toHaveAttribute(
      "download",
    );
  });
});
