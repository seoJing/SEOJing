---
version: alpha
name: SEOJing Paper
description: 웹 이력서, 기술 블로그, CMS와 로컬 워크스페이스에서 함께 쓰는 Paper 디자인 시스템.
colors:
  primary: "#A23B08"
  ink: "#25231F"
  body: "#393732"
  page: "#FFFEFA"
  highlight: "#FF6126"
  secondary: "#625D54"
  tertiary: "#2F4F64"
  neutral: "#F0EEE9"
  surface: "#FFFDF8"
  raised: "#FBF6EA"
  success: "#3D6747"
  warning: "#805325"
  danger: "#9D4D55"
typography:
  h1:
    fontFamily: Paperlogy
    fontSize: clamp(1.75rem, 4vw, 2.75rem)
    fontWeight: 800
    lineHeight: 1.32
    letterSpacing: "-0.045em"
  h2:
    fontFamily: Paperlogy
    fontSize: clamp(1.375rem, 3vw, 1.75rem)
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "-0.035em"
  article:
    fontFamily: A2z
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.85
  body-md:
    fontFamily: A2z
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: A2z
    fontSize: 0.875rem
    fontWeight: 600
    lineHeight: 1.2
rounded:
  xs: 8px
  sm: 12px
  md: 16px
  lg: 22px
  xl: 28px
  full: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
components:
  button-primary:
    backgroundColor: "{colors.tertiary}"
    textColor: "#FFFDF8"
    rounded: "{rounded.full}"
    padding: 16px
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: 16px
  input-default:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 12px
  card-paper:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: 24px
  select-default:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 12px
  switch-on:
    backgroundColor: "{colors.tertiary}"
    textColor: "#FFFDF8"
    rounded: "{rounded.full}"
  dialog-paper:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: 24px
  file-list-item-active:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 12px
  diff-panel:
    backgroundColor: "#1F211D"
    textColor: "#E8E4D9"
    rounded: "{rounded.lg}"
    padding: 12px
  attachment-card:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 8px
---

# SEOJing Paper

서진규의 이력서, 기술 글, 글을 쓰는 도구에 같은 규칙을 적용한다. 이력서를 읽다가 실제 개발 기록을 열어도 글자 크기, 계층, 조작 방식이 이어진다. 위 메타데이터는 문서 도구용 요약이다. 실행 중인 값과 테마의 기준은 [tokens.ts](src/tokens.ts)다.

## 어디서 시작하나요?

- 웹의 `/design-system`에서 테마를 바꾸고 색상 변수를 복사하거나 본문 조판, 기술 탭, 자동 표지, 글 배치를 시험한다. [실제 가이드 소스](<../../apps/web/src/app/(site)/design-system/page.tsx>)와 [인터랙션 예시](<../../apps/web/src/app/(site)/design-system/samples.tsx>)를 함께 볼 수 있다.
- `/design-system/tokens`는 JSON을, `/design-system/tokens?format=css`는 CSS 변수를 내려준다. CSS 파일에는 컴포넌트 스타일과 글꼴이 포함되지 않는다.
- React 19 워크스페이스 패키지는 `private` 상태다. 공개 가이드와 토큰을 독립적으로 쓸 수 있다. [로컬 설치와 독립 예제](README.md)에 따라 React 19 프로젝트에서 시험할 수 있다. npm에 등록된 패키지를 전제로 하지 않는다.
- `pnpm --filter @app/ui sb`로 [Storybook의 제품 예시](../ui/src/paper.stories.tsx)를 연다. 기존 워크스페이스 예시는 [기본 컴포넌트](examples/components.html)와 [세션 화면](examples/okayjing-local-session.html)에서 확인한다.

## 사용법

```tsx
import { Prose, ReadingHeader, Tag } from "@app/design-system";
import "@app/design-system/styles.css";

export function Article() {
  return (
    <article>
      <ReadingHeader
        title="화면이 비어 있던 이유"
        eyebrow={<Tag>디버깅</Tag>}
        byline="서진규"
      />
      <Prose>
        <h2>어느 단계에서 멈췄을까?</h2>
        <p>파일 요청에 성공한 뒤 워커가 실행되는지 확인했습니다.</p>
      </Prose>
    </article>
  );
}
```

`styles.css`는 기본 토큰, 레이아웃, 본문 규칙을 포함한다. 최상위 레이아웃에서 한 번 가져온다. CSS 변수만 쓸 때는 `@app/design-system/foundations.css`를 선택한다. Tailwind 4 연결은 `@app/design-system/tailwind.css`에서 별도로 가져온다. 본문 렌더러나 네트워크 요청은 패키지에 들어가지 않는다.

`@app/design-system/fonts.css`를 쓰면 패키지 내부의 상대 경로에서 A2z 400·600·700, Paperlogy 800, Geist Mono를 불러온다. [글꼴 파일과 라이선스](src/fonts)를 함께 확인한다. 글꼴을 직접 제공하는 서비스는 `--sj-font-body`, `--sj-font-heading`, `--sj-font-mono`를 조정할 수 있다.

본문용 A2z는 [제작자가 배포한 1.001](https://freesentation.blog/a2z) WOFF2의 Regular, SemiBold, Bold를 사용한다. 이전 1.000의 Regular와 SemiBold에서는 ‘꿨’(U+AFE8)의 초성 ㄲ이 보이지 않았다. 글꼴을 바꿀 때는 `/design-system#type`의 ‘바꿨다면’과 본문 및 굵은 글씨로 쓴 ‘바꿨습니다’를 확인한다. 파일의 문자 목록에 음절이 있어도 획이 빠질 수 있으므로 실제 표시 결과를 본다.

## 실제 제품에서 쓰는 기준

| 화면                                                                         | 컴포넌트                                                  | 연결할 때 지킬 점                                                                                                                 |
| ---------------------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| [이력서](../../apps/web/src/features/resume/components/sections/Profile.tsx) | SectionLabel, Timeline, SkillGrid, SectionTabs, Switch    | 경력과 기술명은 텍스트로 유지한다. 좁은 화면에서는 `layout="wrap"`으로 탭을 모두 노출한다.                                        |
| [블로그](../../apps/web/src/features/blog/PostStory.tsx)                     | Story, Tag, PrintCover                                    | 대표 글은 feature, 추천은 card, 검색 결과는 row, 짧은 목록은 compact로 표현한다. 글당 제목 링크 하나와 독립적인 저장 버튼을 둔다. |
| [글 읽기](../../apps/web/src/widgets/article-toolbar/ArticleToolbar.tsx)     | ReadingHeader, ReadingProgress, Prose, IconAction, Dialog | 페이지 제목은 1회, 본문은 h2부터 쓴다. 아이콘은 시각적 모양보다 동작 이름을 읽어 준다.                                            |
| [코드와 발표](src/components/code-viewer.tsx)                                | CodePanel, CodeViewer, FullscreenDialog, CopyButton       | 긴 줄에 가로 스크롤과 줄바꿈 선택을 제공한다. 복사에 실패하면 직접 선택할 수 있게 한다.                                           |
| [CMS](../../apps/web/src/widgets/ops-articles/DocumentMetadata.tsx)          | Input, Textarea, Select, Button, Badge, Card              | 레이블과 입력을 연결한다. 오류에는 사용자가 바꿀 내용을 쓴다. 확인 전에는 원고를 외부로 전송하지 않는다.                          |
| [영상 편집](../../apps/web/src/features/article-video/VideoStudio.tsx)       | ButtonLink, CopyButton, 입력 필드, 색상 토큰              | 파일 저장과 작업 실행을 구분한다. 생성 취소와 브라우저 호환성 안내를 함께 제공한다.                                               |

### 조판과 색상

- 본문 폭은 최대 44rem이다. 기본 글자는 1.125rem, 좁은 화면은 1.0625rem, 행간은 1.85로 둔다. `data-size="small"`과 `data-size="large"`는 글에만 적용한다. 한글은 어절을 유지하고 긴 식별자에는 줄바꿈을 허용한다. 표와 코드는 해당 영역 안에서만 스크롤한다.
- `page` 위에서 제목은 `ink`, 본문은 `body`, 보조 정보는 `inkMuted`, 링크와 주요 버튼은 `anchor`를 사용한다. `primary`는 주제 표기, `highlight`는 점·밑줄·진행률 같은 장식에 쓴다. 상태는 색과 함께 텍스트로 표시한다.
- 문서 전체 테마는 루트의 `dark` 클래스, 독립 표본은 `data-sj-theme="light"` 또는 `"dark"`를 쓴다. `darkColors`는 기본 팔레트의 덮어쓰기 값이다. 테마를 바꿔도 코드와 인쇄용 표지의 팔레트는 유지한다.
- 간격은 `--sj-space-4`처럼 공간 토큰을 사용한다. 컨트롤 높이는 작은 36px, 기본 44px, 큰 50px이다. 모바일에서는 기본 크기 이상을 우선한다. 카드 안의 여백은 콘텐츠 레이아웃에서 정한다.

### 키보드와 모션

페이지가 바뀌는 탐색에는 `LinkStrip`과 실제 링크를 쓴다. 같은 패널을 교체하는 `SectionTabs`에는 고유한 `panelId`와 `role="tabpanel"`을 연결한다. 활성 탭은 좌우 방향키와 Home, End로 바뀐다. 단일 설정을 선택할 때는 `SegmentedControl`을 쓴다.

대화상자는 제목 또는 접근 가능한 이름을 제공하고 `showModal()`로 연다. Escape와 닫기 버튼을 모두 제공한다. WebKit에서도 닫은 뒤 열었던 버튼으로 돌아가도록 포인터로 연 트리거의 초점을 먼저 확인한다. `FullscreenDialog`는 마운트 시 열리고 해제 시 초점을 복원한다.

모션 컴포넌트는 `@app/design-system/motion`에서 가져온다. `motion/styles.css`를 루트에서 한 번 로드하고 `.resume-site` 또는 `.sj-motion` 안에 배치한다. 모션 줄이기 설정과 자바스크립트 실행 전에도 핵심 내용이 읽혀야 한다. 이력서 본문은 항상 보이고 짧은 인사말과 메모에만 효과를 적용한다.

## 변경과 검증

1. [토큰 정의](src/tokens.ts)를 고친 뒤 `pnpm --filter @app/design-system tokens`를 실행한다. 생성한 [foundations.css](src/foundations.css)는 함께 변경한다. `lint`에서 파일이 최신인지 검사한다.
2. [공개 API](src/index.ts)와 대응 타입을 함께 내보낸다. 재사용되는 표현과 키보드 처리는 패키지에서 관리한다. URL, 로컬 저장, CMS 요청과 실제 글은 소비 앱이 담당한다.
3. [컴포넌트 테스트](src/design-system.test.tsx), 실제 Storybook 화면과 `/design-system`의 사용 예를 갱신한다. 기존 props 이름이나 토큰을 바꿀 때 소비 코드와 호환 래퍼를 함께 살핀다.
4. 아래 검사를 실행하고 앱에서도 밝은 화면과 어두운 화면, 모바일, 키보드, 긴 한국어·영문 혼합 제목, 비어 있거나 실패한 상태를 확인한다.

```sh
pnpm --filter @app/design-system lint
pnpm --filter @app/design-system typecheck
pnpm --filter @app/design-system test
pnpm --filter @app/design-system run package:local
pnpm --filter @app/ui build-storybook --output-dir /tmp/seojing-storybook
```
