import {
  ButtonLink,
  LinkStrip,
  SectionLabel,
  Timeline,
  Tag,
  CodePanel,
  CopyButton,
} from "@app/design-system";
import { StickyNote } from "@app/design-system/motion";
import { buildResumeMetadata } from "@/shared/seo/metadata";
import { awards, careers, skillTabs } from "@/features/resume/content/site";
import { StackIcon } from "@/features/resume/components/StackIcon";
import {
  ColorSamples,
  TypeSamples,
  PortfolioSamples,
  EditorSample,
} from "./samples";
import "./guide.css";

export const metadata = buildResumeMetadata(
  "Paper 디자인 시스템 · SEO Jing",
  "서진규의 웹 이력서와 기술 블로그에 쓰인 디자인 토큰, 활자와 인터랙션을 직접 살펴보세요.",
  "/design-system",
);

const sections = [
  ["color", "색상과 간격"],
  ["type", "타이포그래피"],
  ["portfolio", "이력서"],
  ["editor", "블로그와 CMS"],
  ["usage", "사용법"],
] as const;

function Heading({ index, subtitle }: { index: number; subtitle: string }) {
  return (
    <div className="paper-section-heading">
      <SectionLabel
        number={String(index + 1).padStart(2, "0")}
        label={subtitle}
      />
      <h2>{sections[index]![1]}</h2>
    </div>
  );
}

const components = [
  [
    "경력과 기술 스택",
    ["SectionLabel", "Timeline", "SkillGrid", "SectionTabs"],
    "날짜 순서가 중요한 경력은 타임라인에, 분류를 오가는 기술 스택은 탭 패널에 넣습니다. 기술 이름은 아이콘만 보일 때도 읽을 수 있습니다.",
    "#portfolio",
  ],
  [
    "목록과 탐색",
    ["Wordmark", "LinkStrip", "Story", "Tag", "PrintCover"],
    "링크마다 주소가 있으면 탐색 목록을 씁니다. Story의 제목에는 글 링크 하나를 두고, 저장 버튼은 별도의 action 영역에 배치합니다.",
    "#editor",
  ],
  [
    "긴 글과 코드",
    ["ReadingHeader", "Prose", "ReadingProgress", "CodePanel", "CodeViewer"],
    "페이지 제목은 한 번만 표시합니다. 본문은 글자 크기를 조절할 수 있고, 코드는 들여쓰기를 유지한 채 전체 화면에서 줄 바꿈을 선택할 수 있습니다.",
    "#type",
  ],
  [
    "값 입력과 선택",
    [
      "Input",
      "Textarea",
      "Select",
      "Switch",
      "ThemeSwitch",
      "SegmentedControl",
    ],
    "입력 조건은 설명으로, 수정할 부분은 오류로 연결합니다. 즉시 반영되는 설정에는 스위치, 동시에 한 가지 값만 고르면 되는 설정에는 버튼 그룹을 씁니다.",
    "#editor",
  ],
  [
    "동작과 대화상자",
    [
      "Button",
      "ButtonLink",
      "IconAction",
      "CopyButton",
      "Dialog",
      "FullscreenDialog",
    ],
    "다른 페이지로 가거나 파일을 받는 동작은 링크로 만듭니다. 아이콘 버튼에는 동작 이름을 붙이고, 대화상자가 닫히면 열었던 위치로 초점을 돌려줍니다.",
    "#editor",
  ],
] as const;

const example = [
  'import { Button, Prose } from "@app/design-system"',
  'import "@app/design-system/styles.css"',
  "",
  "export function Example() {",
  "  return <Prose>",
  "    <p>작업을 저장하시겠어요?</p>",
  '    <Button variant="primary" type="submit">저장</Button>',
  "  </Prose>",
  "}",
].join("\n");

export default function DesignSystemPage() {
  const icons = skillTabs[0]!.items
    .slice(0, 6)
    .map((name) => ({ name, icon: <StackIcon name={name} /> }));
  return (
    <div className="paper-guide sj-motion">
      <header className="paper-hero">
        <div>
          <div className="paper-kicker">
            SEO Jing <span> / </span> Design System
          </div>
          <h1>
            Paper<span>.</span>
          </h1>
          <p>
            이력서의 메모 한 장부터 기술 블로그의 긴 글까지, 서진규의 웹사이트를
            구성하는 디자인 시스템입니다.
          </p>
        </div>
        <div className="paper-stack">
          <StickyNote
            radius="8px"
            revealLabel="메모 열기 ↗"
            hint="끌어 보세요"
            revealedContent={
              <a href="/#profile-contents">
                이력서에서
                <br />
                메모 찾아보기 ↗
              </a>
            }
          >
            <span className="paper-note-head">
              SEO Jing <span>01 / 05</span>
            </span>
            <svg viewBox="0 0 160 160" fill="currentColor" aria-hidden>
              {Array.from({ length: 12 }, (_, i) => (
                <rect
                  key={i}
                  x={71}
                  y={5}
                  width={18}
                  height={72}
                  rx={1.5}
                  transform={"rotate(" + i * 30 + " 80 80)"}
                />
              ))}
              <circle cx="80" cy="80" r="23" />
            </svg>
          </StickyNote>
        </div>
      </header>
      <LinkStrip className="paper-nav" label="디자인 시스템 목차">
        {sections.map(([id, label], i) => (
          <a key={id} href={"#" + id}>
            <span>0{i + 1}</span>
            {label}
          </a>
        ))}
      </LinkStrip>
      <section id="color">
        <Heading index={0} subtitle="Foundations" />
        <p className="paper-lead">
          본문과 보조 문구, 링크에 쓰는 색을 용도별로 정했습니다. 아래에서
          테마를 바꾸거나 색을 눌러 CSS 변수를 복사해 보세요.
        </p>
        <ColorSamples />
        <div className="paper-downloads">
          <p>
            밝은 테마와 어두운 테마, 활자와 간격을 한 번에 내려받을 수 있습니다.
          </p>
          <div className="paper-actions">
            <ButtonLink
              download="paper-tokens.json"
              href="/design-system/tokens"
              variant="outline"
            >
              토큰 JSON ↓
            </ButtonLink>
            <ButtonLink
              download="paper.css"
              href="/design-system/tokens?format=css"
              variant="outline"
            >
              CSS 변수 ↓
            </ButtonLink>
          </div>
        </div>
      </section>
      <section id="type">
        <Heading index={1} subtitle="Typography" />
        <p className="paper-lead">
          제목은 Paperlogy, 한글 본문은 A2z, 코드와 수치는 Geist Mono를 씁니다.
          본문 폭은 최대 44rem, 줄 간격은 글자 크기의 1.85배입니다.
        </p>
        <TypeSamples />
        <div className="paper-downloads">
          <p>글꼴별 저작권과 사용 조건을 확인할 수 있습니다.</p>
          <div className="paper-actions">
            <ButtonLink variant="outline" href="/fonts/PT-and-OFL.txt">
              A2z · Paperlogy
            </ButtonLink>
            <ButtonLink variant="outline" href="/fonts/Geist-OFL.txt">
              Geist Mono
            </ButtonLink>
          </div>
        </div>
      </section>
      <section id="portfolio">
        <Heading index={2} subtitle="Portfolio" />
        <p className="paper-lead">
          경력과 활동에는 같은 목록을 씁니다. 기술 스택은 탭으로 분류하고 아이콘
          아래에 이름을 표시할 수 있습니다.
        </p>
        <PortfolioSamples
          icons={icons}
          timeline={
            <div className="paper-timelines">
              <Timeline entries={careers.slice(0, 3)} />
              <Timeline entries={awards.slice(0, 2)} />
            </div>
          }
        />
        <a className="paper-live" href="/#skills">
          이력서에서 보기 ↗
        </a>
      </section>
      <section id="editor">
        <Heading index={3} subtitle="Editorial" />
        <p className="paper-lead">
          글 주소가 같으면 같은 그림이 나옵니다. 표지용 그림을 만들고 카드와
          목록에서 제목이 어떻게 보이는지 비교해 보세요.
        </p>
        <EditorSample />
        <a className="paper-live" href="/blog">
          블로그에서 보기 ↗
        </a>
      </section>
      <section id="usage">
        <Heading index={4} subtitle="Usage" />
        <p className="paper-lead">
          React 19 프로젝트에서 사용하는 예시입니다.{" "}
          <code>@app/design-system</code>은 이 사이트의 비공개 패키지입니다.
          다른 프로젝트에서는 위의 CSS 변수와 JSON 토큰을 독립적으로 쓸 수
          있습니다.
        </p>
        <CodePanel
          title="React · TSX"
          meta={<CopyButton value={example}>코드 복사</CopyButton>}
        >
          <pre tabIndex={0}>
            <code>{example}</code>
          </pre>
        </CodePanel>
        <div className="paper-inventory">
          <h3>어디에 어떤 컴포넌트를 쓸까요?</h3>
          {components.map(([title, items, usage, href]) => (
            <details key={title}>
              <summary>{title}</summary>
              <p>{usage}</p>
              <ul>
                {items.map((item) => (
                  <li key={item}>
                    <code>{item}</code>
                  </li>
                ))}
              </ul>
              <a className="paper-live" href={href}>
                예시로 이동 ↑
              </a>
            </details>
          ))}
        </div>
        <div className="paper-notes">
          <div>
            <Tag tone="accent">접근성</Tag>
            <p>
              Tab으로 조작할 항목에 도달하고, 방향키로 탭을 옮깁니다. 대화상자는
              Esc로 닫을 수 있습니다.
            </p>
          </div>
          <div>
            <Tag tone="accent">모션</Tag>
            <p>
              메모를 떼는 동작은 버튼으로도 실행할 수 있습니다. 모션은{" "}
              <code>@app/design-system/motion</code>에서 별도로 불러옵니다.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
