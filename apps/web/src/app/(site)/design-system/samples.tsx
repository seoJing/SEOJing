"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  Button,
  CopyButton,
  Dialog,
  Input,
  Prose,
  SectionTabs,
  SegmentedControl,
  SkillGrid,
  Story,
  Switch,
  Tag,
  ThemeSwitch,
  PrintCover,
  cssTokenName,
  seojingTokens,
  type SkillGridProps,
} from "@app/design-system";
import { CoverPrint } from "@/features/blog/CoverPrint";
import { isArticleSlug } from "@/shared/content/native-document";
import { readingSizes, type ReadingSize } from "@/features/blog/reading-size";

const colors = [
  ["page", "바탕"],
  ["ink", "제목"],
  ["body", "본문"],
  ["inkMuted", "보조 문구"],
  ["primary", "강조 문구"],
  ["anchor", "링크"],
  ["highlight", "진행 표시"],
  ["success", "성공"],
  ["warning", "주의"],
  ["danger", "오류"],
  ["paperSurface", "대화상자"],
  ["paperRaised", "입력 영역"],
] as const;
const spaceSteps = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16] as const;

export function ColorSamples() {
  const [dark, setDark] = useState(false);
  const palette = dark
    ? { ...seojingTokens.colors, ...seojingTokens.darkColors }
    : seojingTokens.colors;
  const [selected, setSelected] = useState("");
  const [fallback, setFallback] = useState("");
  async function copy(name: string) {
    const variable = "var(" + name + ")";
    try {
      await navigator.clipboard.writeText(variable);
      setSelected(variable);
      setFallback("");
    } catch {
      setSelected("");
      setFallback(variable);
    }
  }
  return (
    <>
      <div className="paper-colors" data-sj-theme={dark ? "dark" : "light"}>
        <div className="paper-sample-bar">
          <strong>{dark ? "어두운 배경" : "밝은 배경"}</strong>
          <ThemeSwitch
            dark={dark}
            label="색상 예제 다크 모드"
            onChange={setDark}
          />
        </div>
        <div className="paper-swatches">
          {colors.map(([key, label]) => {
            const name = cssTokenName("color", key);
            return (
              <button
                type="button"
                key={key}
                aria-label={label + " " + palette[key] + " " + name + " 복사"}
                onClick={() => void copy(name)}
              >
                <span style={{ backgroundColor: "var(" + name + ")" }} />
                <b>{label}</b>
                <code>{palette[key]}</code>
              </button>
            );
          })}
        </div>
        <p role="status">
          {selected
            ? selected + " 복사했어요"
            : fallback
              ? "아래 변수를 직접 복사해 주세요."
              : "색을 누르면 CSS 변수가 복사됩니다."}
        </p>
        {fallback && (
          <Input
            aria-label="선택한 CSS 변수"
            value={fallback}
            readOnly
            onFocus={(e) => e.target.select()}
          />
        )}
      </div>
      <div className="paper-spacing">
        <h3>
          간격 <code>--sj-space-*</code>
        </h3>
        <ul>
          {spaceSteps.map((key) => (
            <li key={key}>
              <i style={{ height: seojingTokens.spacing[key] }} />
              <code>{seojingTokens.spacing[key]}</code>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function TypeSamples() {
  const [size, setSize] = useState<ReadingSize>("normal");
  return (
    <div className="paper-specimen">
      <div className="paper-sample-bar">
        <strong>Prose</strong>
        <SegmentedControl
          label="예제 글자 크기"
          options={readingSizes}
          value={size}
          onChange={setSize}
        />
      </div>
      <Prose data-size={size}>
        <h3>글을 읽다가 자리를 비워도 괜찮아요.</h3>
        <p>
          다시 찾아왔을 때 읽던 문단을 빠르게 찾을 수 있도록 가까운 소제목을
          기억합니다. <a href="/blog?view=recent">최근 읽은 글</a>에서 제목을
          누르면 그 위치로 돌아갑니다.
        </p>
        <p>
          읽은 위치는 브라우저의 <code>localStorage</code>에 저장합니다. 기기를
          바꿨다면 읽은 기록은 이어지지 않습니다.
        </p>
      </Prose>
    </div>
  );
}

export function PortfolioSamples({
  icons,
  timeline,
}: {
  icons: SkillGridProps["items"];
  timeline: ReactNode;
}) {
  const [panel, setPanel] = useState<"skills" | "career">("skills");
  const [labels, setLabels] = useState(true);
  return (
    <div>
      <div className="paper-sample-bar">
        <SectionTabs
          label="이력서 예시"
          options={[
            { id: "skills", label: "기술 스택" },
            { id: "career", label: "경력과 활동" },
          ]}
          panelId="sample-portfolio"
          value={panel}
          onChange={setPanel}
        />
        {panel === "skills" && (
          <Switch
            label="이름 표시"
            checked={labels}
            onClick={() => setLabels(!labels)}
          />
        )}
      </div>
      <div
        id="sample-portfolio"
        role="tabpanel"
        aria-labelledby={"sample-portfolio-" + panel}
        tabIndex={0}
      >
        {panel === "skills" ? (
          <SkillGrid items={icons} showNames={labels} />
        ) : (
          timeline
        )}
      </div>
    </div>
  );
}

const initial = "seojing/design-system";
export function EditorSample() {
  const [slug, setSlug] = useState(initial);
  const [variant, setVariant] = useState<"card" | "row">("row");
  const dialog = useRef<HTMLDialogElement>(null);
  const error = !slug.trim()
    ? "글 주소를 입력해 주세요."
    : !isArticleSlug(slug)
      ? "글자, 숫자, 하이픈, 밑줄로 만든 경로를 /로 구분해 주세요."
      : undefined;
  const seed = "/blog/" + slug;
  return (
    <>
      <div className="paper-editor">
        <div>
          <Input
            label="글 주소"
            value={slug}
            description="예시 주소를 바꿔도 실제 글은 변경되지 않습니다."
            maxLength={96}
            error={error}
            onChange={(e) => setSlug(e.target.value)}
          />
          <div className="paper-actions">
            <Button
              variant="primary"
              disabled={!!error}
              aria-haspopup="dialog"
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true });
                dialog.current?.showModal();
              }}
            >
              표지 크게 보기
            </Button>
            <Button
              variant="outline"
              onClick={() => setSlug(initial)}
              disabled={slug === initial}
            >
              초기화
            </Button>
          </div>
        </div>
        {!error && <CoverPrint slug={slug} />}
      </div>
      <div className="paper-sample-bar">
        <strong>Story</strong>
        <SegmentedControl
          label="글 배치"
          value={variant}
          options={[
            { id: "row", label: "목록" },
            { id: "card", label: "카드" },
          ]}
          onChange={setVariant}
        />
      </div>
      <div className="paper-story">
        <Story
          href="/blog"
          heading="h3"
          variant={variant}
          title="SEO Jing 기술 블로그"
          description="서비스를 만들고 운영하며 마주친 문제와 해결 과정을 기록합니다."
          image={!error && <PrintCover seed={seed} />}
          eyebrow="SEOJing"
          meta={
            <>
              <Tag>개발</Tag>
              <Tag>디자인 시스템</Tag>
            </>
          }
        />
      </div>
      <Dialog
        ref={dialog}
        title="자동 표지"
        description="1200 × 800 px · PNG"
        actions={
          <>
            <CopyButton
              value={"<PrintCover seed={" + JSON.stringify(seed) + "} />"}
            >
              코드 복사
            </CopyButton>
            <Button variant="primary" onClick={() => dialog.current?.close()}>
              닫기
            </Button>
          </>
        }
      >
        <PrintCover seed={seed} label="자동으로 생성한 표지" />
      </Dialog>
    </>
  );
}
