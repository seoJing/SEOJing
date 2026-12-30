# SEO Jing Paper

이력서, 기술 블로그, CMS에 쓰는 React 19 디자인 시스템입니다. 로컬 검토용 알파 패키지입니다. 외부 레지스트리에는 게시하지 않았습니다.

## 설치

저장소 루트에서 `pnpm --filter @app/design-system run package:local`을 실행합니다. `packages/design-system/dist`에 생긴 `app-design-system-0.1.0-alpha.0.tgz`를 React 19와 React DOM 19가 있는 프로젝트에 복사합니다.

```sh
pnpm add ./app-design-system-0.1.0-alpha.0.tgz
```

ES 모듈과 타입 선언을 제공합니다. 스타일은 CSS 가져오기와 상대 경로 글꼴을 지원하는 빌드 도구에서 한 번만 불러옵니다. 별도의 Tailwind 설정 없이 사용할 수 있습니다.

```tsx
import { Prose, ReadingHeader, Tag } from "@app/design-system";
import "@app/design-system/styles.css";
import "@app/design-system/fonts.css";

export function Article() {
  return (
    <article
      className="sj-theme-paper"
      data-sj-theme="light"
      style={{ maxWidth: "var(--sj-reading-measure)", marginInline: "auto" }}
    >
      <ReadingHeader
        title="화면이 비어 있던 이유"
        eyebrow={<Tag tone="accent">디버깅</Tag>}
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

## 선택해서 쓰기

- `data-sj-theme="dark"`를 지정해 어두운 팔레트를 적용합니다. 글자색과 배경을 물려받을 범위에 `sj-theme-paper`를 추가합니다.
- `@app/design-system/foundations.css`는 CSS 변수만 제공합니다. TypeScript에서는 `@app/design-system/tokens`의 `seojingTokens`를 가져옵니다.
- `fonts.css`는 선택 사항입니다. A2z, Paperlogy, Geist Mono를 쓸 때 패키지의 `fonts` 폴더에 든 두 OFL 고지를 보존합니다.
- `@app/design-system/motion`은 별도 진입점입니다. `@app/design-system/motion/styles.css`를 가져와 `sj-motion` 안에 배치합니다. 모션을 줄여도 핵심 정보와 동작은 남겨 둡니다.
- 이동은 `ButtonLink`, 작업은 `Button`을 사용합니다. `IconAction`에는 동작을 설명하는 `label`을 넣습니다. `SectionTabs`의 `panelId`는 연결한 패널의 `id`와 맞춥니다.
- 문서에는 대표 제목을 하나만 둡니다. `ReadingHeader`가 `h1`을 렌더링하므로 이어지는 내용은 `h2`에서 시작합니다. `Prose`에 전달할 콘텐츠의 유효성 확인과 정제는 소비 앱이 맡습니다.

웹 가이드 경로는 `/design-system`입니다. 작업 저장소의 `packages/design-system/DESIGN.md`에서 컴포넌트별 사용처와 변경 절차를 확인할 수 있습니다.
