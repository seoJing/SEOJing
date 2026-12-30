import type { Meta, StoryObj } from "@storybook/react";
import { useRef, useState, type ReactNode } from "react";
import {
  IoBookmark,
  IoBookmarkOutline,
  IoSearchOutline,
} from "react-icons/io5";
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
  SectionLabel,
  SectionTabs,
  SegmentedControl,
  Select,
  SkillGrid,
  Story,
  Switch,
  Tag,
  Textarea,
  ThemeSwitch,
  Timeline,
} from "@app/design-system";
import { CodeBlock } from "./article/code-block";

function Surface({
  children,
  dark = false,
}: {
  children: ReactNode;
  dark?: boolean;
}) {
  return (
    <div
      data-sj-theme={dark ? "dark" : "light"}
      style={{
        padding: "clamp(20px,5vw,64px)",
        background: "var(--sj-color-page)",
        color: "var(--sj-color-ink)",
        fontFamily: "var(--sj-font-body)",
      }}
    >
      <div
        style={{
          display: "grid",
          gap: 32,
          maxWidth: "var(--sj-reading-width)",
          margin: "auto",
        }}
      >
        {children}
      </div>
    </div>
  );
}

const meta = {
  title: "Paper/실제 사용 예시",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Sample = StoryObj<typeof meta>;

function Journal({ dark = false }: { dark?: boolean }) {
  const [saved, setSaved] = useState(false);
  const [theme, setTheme] = useState(dark);
  return (
    <Surface dark={theme}>
      <SectionLabel
        label="SEO Jing"
        end={
          <ThemeSwitch label="어두운 테마" dark={theme} onChange={setTheme} />
        }
      />
      <Story
        href="#article"
        variant="feature"
        heading="h1"
        title="아카이브에서 글 하나를 불러오기까지"
        eyebrow="프론트엔드 · 2026. 11. 14."
        description="필요한 글이 한 편일 때 목록 전체를 함께 불러오던 원인을 찾았습니다."
        meta="글 읽기 →"
        image={<PrintCover seed="journal/profile" />}
      />
      <LinkStrip label="분야">
        <a href="#all" aria-current="page">
          전체 글 <span>3</span>
        </a>
        <a href="#portfolio">이력서</a>
        <a href="#engineering">개발</a>
      </LinkStrip>
      <Story
        href="#article"
        variant="row"
        title="두 가지 테마를 유지하는 작은 규칙"
        image={<PrintCover seed="journal/theme" />}
        eyebrow="디자인 시스템"
        description="한 곳에서 바탕과 글자 색을 바꾸고 같은 컴포넌트로 확인합니다."
        meta={<Tag>CSS</Tag>}
        action={
          <IconAction
            aria-pressed={saved}
            label={saved ? "저장 취소" : "글 저장"}
            onClick={() => setSaved(!saved)}
          >
            {saved ? <IoBookmark /> : <IoBookmarkOutline />}
          </IconAction>
        }
      />
      <Story
        href="#reader"
        variant="compact"
        title="독자가 고른 글자 크기를 기억하기"
        meta="접근성 · 4분 읽기"
      />
    </Surface>
  );
}
export const BlogHome: Sample = { render: () => <Journal /> };
export const BlogHomeDark: Sample = { render: () => <Journal dark /> };

function Reader() {
  const [size, set] = useState("normal");
  return (
    <Surface>
      <ReadingProgress label="읽은 분량" value={38} />
      <ReadingHeader
        title="독자가 고른 글자 크기를 기억하기"
        eyebrow="블로그 / 웹 개발"
        description="가장 가까운 소제목을 기준으로 읽던 위치도 복원합니다."
        byline="서진규 · 4분 읽기"
      />
      <div style={{ marginInline: "auto" }}>
        <SegmentedControl
          value={size}
          onChange={set}
          label="글자 크기"
          options={[
            { id: "small", label: "작게" },
            { id: "normal", label: "기본" },
            { id: "large", label: "크게" },
          ]}
        />
      </div>
      <Prose data-size={size}>
        <p>
          브라우저가 로컬 저장소를 차단한 경우에도 글을 읽고 글자 크기를 바꿀 수
          있어야 합니다.
        </p>
        <h2>한글 본문과 코드</h2>
        <p>
          단락의 폭은 최대 <code>44rem</code>입니다.{" "}
          <a href="#code">코드 예시</a>에서 전체 보기를 선택할 수 있습니다.
        </p>
        <CodeBlock language="css">
          {".story { max-width: var(--sj-reading-measure); }"}
        </CodeBlock>
        <blockquote>
          가까운 소제목을 기억하면 글자 크기를 바꿨을 때도 읽던 문단을 다시 찾을
          수 있습니다.
        </blockquote>
      </Prose>
    </Surface>
  );
}
export const Article: Sample = { render: () => <Reader /> };

function Portfolio() {
  const [tab, set] = useState("activity");
  const [names, setNames] = useState(true);
  return (
    <Surface>
      <SectionLabel number="01" label="ABOUT ME" end="PROFILE" />
      <SectionTabs
        value={tab}
        onChange={set}
        options={[
          { id: "activity", label: "활동" },
          { id: "skills", label: "기술" },
        ]}
        label="이력서 분류"
        panelId="profile"
      />
      <div
        id="profile"
        role="tabpanel"
        tabIndex={0}
        aria-labelledby={"profile-" + tab}
      >
        {tab === "activity" ? (
          <Timeline
            entries={[
              {
                period: "2026",
                title: "디자인 시스템 개발",
                note: "웹 이력서와 블로그",
              },
              { period: "2025", title: "기술 블로그 운영" },
            ]}
          />
        ) : (
          <>
            <Switch
              label="이름 표시"
              checked={names}
              onClick={() => setNames(!names)}
            />
            <SkillGrid
              showNames={names}
              items={[
                { name: "React", icon: "R" },
                { name: "TypeScript", icon: "TS" },
                { name: "CSS", icon: "CSS" },
              ]}
            />
          </>
        )}
      </div>
      <div>
        <ButtonLink href="#profile">프로필 보기</ButtonLink>
      </div>
    </Surface>
  );
}
export const Resume: Sample = { render: () => <Portfolio /> };

function Fields() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [title, set] = useState("");
  return (
    <Surface>
      <SectionLabel number="02" label="CMS" />
      <Input
        label="제목"
        description="목록과 글 상단에 표시됩니다."
        value={title}
        onChange={(e) => set(e.target.value)}
        error={!title.trim() ? "제목을 입력해 주세요." : undefined}
      />
      <Select
        label="분류"
        options={[
          { label: "개발", value: "engineering" },
          { label: "디자인", value: "design" },
        ]}
      />
      <Textarea label="소개" rows={3} />
      <div
        style={{
          display: "flex",
          gap: 16,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <Button
          variant="primary"
          disabled={!title.trim()}
          onClick={() => dialog.current?.showModal()}
        >
          미리보기
        </Button>
        <CopyButton value={title} disabled={!title.trim()}>
          제목 복사
        </CopyButton>
        <IconAction label="검색">
          <IoSearchOutline />
        </IconAction>
      </div>
      <Dialog
        ref={dialog}
        title="목록 미리보기"
        actions={<Button onClick={() => dialog.current?.close()}>닫기</Button>}
      >
        <Story
          variant="card"
          href="#article"
          title={title}
          image={<PrintCover seed={title} />}
        />
      </Dialog>
    </Surface>
  );
}
export const Editor: Sample = { render: () => <Fields /> };
