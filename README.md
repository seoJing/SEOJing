<div align="center">

# SEOJing

[![codecov](https://codecov.io/gh/seoJing/SEOJing/branch/main/graph/badge.svg)](https://codecov.io/gh/seoJing/SEOJing)

![Vinext](https://img.shields.io/badge/Vinext-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Storybook](https://img.shields.io/badge/Storybook-FF4785?style=flat-square&logo=storybook&logoColor=white)

[웹 이력서](https://seojing.com/) · [기술 블로그](https://seojing.com/blog)

</div>

## 서진규의 웹 이력서와 기술 블로그

이력서에서 프로젝트를 살펴보고 실제 문제를 다룬 글로 이동할 수 있다. 공개 페이지는 Vinext와 Cloudflare Workers로 렌더링한다. CMS의 공개 문서 사본은 D1에서 읽는다.

- [개편 기록과 CMS 사용법](docs/editorial-redesign.md)
- [Paper 디자인 시스템](packages/design-system/DESIGN.md) · [React 패키지 설치 예제](packages/design-system/README.md)
- [표지 삽화와 제작 프롬프트](docs/editorial-artwork.md)
- [MDX 이관과 데이터 보존 범위](docs/post-management-retirement.md)

## 로컬 실행

Node.js 24와 pnpm 10.19.0에서 확인했다. 처음 실행할 때 로컬 D1에 테이블을 만든다. 이 과정은 운영 글을 가져오지 않는다. 로컬에 공개 사본이 없어도 `/design-system`과 Storybook에서 화면 상태를 시험할 수 있다.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm --filter @app/web exec wrangler d1 execute ANALYTICS_DB --local --file ./migrations/0002_public_articles.sql
corepack pnpm --filter @app/web exec wrangler d1 execute ANALYTICS_DB --local --file ./migrations/0003_public_content_revision.sql
corepack pnpm --filter @app/web dev
```

별도 터미널에서 `pnpm --filter @app/ui sb`로 Storybook을 연다. 디자인 토큰은 `packages/design-system/src/tokens.ts`에서 수정하고 `pnpm --filter @app/design-system tokens`로 CSS를 갱신한다.

## 검증

```sh
pnpm lint
pnpm format:check
pnpm test:coverage
pnpm --filter @app/design-system run package:local
pnpm --filter @app/web test:smoke
pnpm --filter @app/web exec tsc --noEmit --incremental false
pnpm build
pnpm --filter @app/web public:readback:test
pnpm --filter @app/web worker:size:check
```
