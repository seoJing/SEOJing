/**
 * 사이트의 모든 문구는 이 파일 한 곳에서 관리합니다. (콘텐츠 + `ui` 화면 문구)
 * - 문구를 고칠 때는 여기만 수정하면 됩니다.
 * - 다국어로 확장할 때는 이 파일을 로케일별(ko/en…)로 나누고 `t()` 가 고르게 하면 됩니다.
 * - `{name}` 같은 자리표시자는 `fmt()` 로 채웁니다.
 *
 * 이력서 콘텐츠. 출처: 서진규_이력서_포트폴리오_v2 (2026-12-16 KST).
 */
export const profile = {
  name: "서진규",
  nameEn: "SEO Jing",
  role: "Frontend Developer",
  tagline: [
    "안녕하세요.",
    "필요한 일을 먼저 찾는",
    "프론트엔드 개발자 서진규입니다.",
  ],
  intro:
    "학교에 팀 프로젝트 운영 도구를 제안하고, 실제 수업 4개 분반에서 운영했습니다.\n학생이 작성하던 제안서가 사라진다는 문의를 받아, 저장이 충돌해도 초안이 남도록 고쳤습니다.",
  photo: "/resume/portrait.webp",
  resumePdf: "",
  typing: "seojing.com/blog",
  email: "tjwlsrb1021@kyonggi.ac.kr",
  links: [
    { label: "Github", href: "https://github.com/seoJing" },
    { label: "Blog", href: "/blog" },
    { label: "디자인시스템", href: "/design-system", disabled: true },
  ],
  socials: [
    { label: "GitHub", href: "https://github.com/seojing" },
    { label: "Instagram", href: "https://www.instagram.com/seojing__/" },
    {
      label: "Notion",
      href: "https://fresh-neighbor-48b.notion.site/b947f46ec7b849b6b0b7e5d796898541",
    },
  ],
};

export const careers = [
  {
    period: "2026.06 - 2026.12",
    title: "OTP · 팀장·프론트엔드 파트장",
  },
  { period: "2026.03 - 현재", title: "SEOJing · 개인 기술 블로그 개발·운영" },
  { period: "2025.03 - 현재", title: "C-Lab CoreTeam · 프론트엔드" },
  { period: "2022.03 입학", title: "경기대학교 컴퓨터공학과" },
];

export const awards = [
  {
    period: "2026",
    title: "KHUTHON 2026 최우수상 · 소음 팀",
    note: "서비스를 기획하고 화면을 디자인했으며, 최종 발표를 맡았어요.",
    href: "https://thon.khlug.org/about/2026",
  },
  {
    period: "2026",
    title: "Cloudflare vinext 오픈소스 기여",
    note: "한글 주소의 RSC 오류를 재현해 제보했고, 메인테이너의 별도 수정이 v0.0.35에 반영됐습니다.",
    href: "https://github.com/cloudflare/vinext/issues/676",
  },
  {
    period: "2026.03 -",
    title: "C-Lab 프론트엔드 스터디장",
    note: "스터디원이 아는 부분은 건너뛸 수 있도록 진단 문제를 만들고, HTML·CSS·JavaScript와 React 교안을 준비했어요.",
  },
];

export const skillTabs = [
  {
    id: "frontend",
    label: "프론트엔드",
    highlights: [
      [
        "화면 구성",
        "React·TypeScript로 컴포넌트의 상태와 입력값을 다루고, Next.js·vinext로 페이지와 콘텐츠를 구성합니다.",
      ],
      [
        "데이터와 상태",
        "TanStack Query로 서버 데이터의 조회와 캐시를 관리하고, 저장 결과에 따라 화면 상태를 갱신합니다.",
      ],
      [
        "스타일링",
        "Tailwind CSS로 반응형 레이아웃과 상태별 스타일을 만들고, Vanilla Extract로 타입이 있는 스타일을 작성합니다.",
      ],
    ],
    items: [
      "React",
      "TypeScript",
      "JavaScript",
      "Next.js",
      "vinext",
      "Vite",
      "Tailwind CSS",
      "TanStack Query",
      "Vanilla Extract",
    ],
  },
  {
    id: "quality",
    label: "테스트·품질",
    highlights: [
      [
        "흐름 테스트",
        "Playwright로 저장이 충돌해도 작성 중인 내용이 남는지 확인하고, 원격 디버깅과 실기기 테스트로 모바일 문제를 좁힙니다.",
      ],
      [
        "로직과 API 응답",
        "Vitest로 분기와 상태 변화를 확인하고, MSW로 성공·실패 응답을 재현합니다.",
      ],
    ],
    items: ["Playwright", "Vitest", "MSW"],
  },
  {
    id: "backend",
    label: "백엔드·인프라",
    highlights: [
      [
        "콘텐츠 API와 데이터",
        "Fastify로 API를 만들고 PostgreSQL에 본문, 공개 상태, 수정 이력을 저장합니다.",
      ],
      [
        "배포와 발행",
        "Cloudflare Workers에서 웹을 운영하고, 새 글은 앱을 다시 배포하지 않아도 발행할 수 있도록 분리했습니다.",
      ],
    ],
    items: ["Cloudflare Workers", "Vercel", "Fastify", "PostgreSQL"],
  },
  {
    id: "workflow",
    label: "협업·AI 도구",
    highlights: [
      [
        "변경 이력과 리뷰",
        "Git과 GitHub로 변경 이력을 나누고, PR에서 코드와 검증 결과를 확인합니다.",
      ],
      [
        "구현 계획과 검수",
        "팀별 저장소 규칙과 검증 절차를 따르고, 기존 코드나 공개 사례를 비교해 선택 이유와 검증 방법을 계획에 남깁니다.",
      ],
    ],
    items: [
      "Git",
      "GitHub",
      "Codex",
      "Claude Code",
      "Hermes",
      "OpenClaw",
      "Jev",
    ],
  },
];

type ProjectPart = Pick<
  Project,
  "id" | "title" | "description" | "highlights" | "stack" | "demo"
>;

export type Project = {
  id: string;
  category: string;
  period: string;
  status: string;
  title: string;
  summary: string;
  homeDescription: string;
  description: string;
  role: string;
  highlights: string[];
  stack: string[];
  parts?: ProjectPart[];
  image?: string;
  repo?: string;
  demo?: string;
};

const seojingParts: ProjectPart[] = [
  {
    id: "resume",
    title: "웹 이력서·Paper",
    description:
      "제가 맡은 프로젝트와 만들면서 풀어 본 문제를 모은 웹 이력서예요. Next.js에서 만든 포스트잇을 vinext로 옮겼고, 이력서와 블로그에서 같은 Paper 컴포넌트를 쓰도록 정리했습니다.",
    highlights: [
      "기존 블로그 주소를 유지하며 웹 이력서를 vinext 홈으로 이관",
      "3D 포스트잇의 WebGL 렌더 범위를 종이와 그림자 주변으로 줄임",
      "Paper 디자인시스템의 컴포넌트, 예제와 사용 방법을 문서화",
    ],
    stack: [
      "React",
      "TypeScript",
      "vinext",
      "GSAP",
      "Lenis",
      "WebGL",
      "Tailwind CSS",
    ],
    demo: "/",
  },
  {
    id: "blog",
    title: "기술 블로그·CMS",
    description:
      "기술 글을 올리는 화면과 글의 본문·개정 이력을 관리하는 CMS를 직접 만들고 운영합니다. 공개 사이트는 Cloudflare D1의 공개 사본을 읽고, 상세 글의 사본을 조회하지 못하면 Fastify API로 확인합니다.",
    highlights: [
      "MDX 본문이 Worker 번들 한도에 막히자 Fastify·PostgreSQL CMS로 본문을 분리",
      "글 카드를 24개로 제한하고 원본 대신 AVIF를 전송해 첫 화면 경량화",
      "배포 후 공개 글 본문과 비공개 글의 목록 제외·404를 GitHub Actions로 확인",
      "코드 블록 전체보기, JSON-LD·sitemap·RSS·llms.txt 구성",
    ],
    stack: [
      "TypeScript",
      "vinext",
      "Cloudflare Workers",
      "Fastify",
      "PostgreSQL",
    ],
    demo: "/blog",
  },
];

export const projects: Project[] = [
  {
    id: "1",
    category: "학과 도입 서비스",
    period: "2026.06 - 2026.12",
    status: "4개 분반 운영",
    title: "OTP",
    homeDescription:
      "학교에 먼저 제안해 객체지향 프로그래밍 4개 분반에서 운영했습니다. 2027년에는 심화캡스톤 담당 교수 한 분의 수업에 적용하기로 했습니다.",
    summary: "제출 현황과 교수자 피드백을 팀원 모두가 보는 수업 운영 도구",
    description:
      "팀장이 제출하고 받은 피드백을 팀원이 다시 전달받아야 하는 문제에서 시작했습니다. 학생은 팀별 제안서·회의록·발표 자료를 관리하고, 교수자는 팀 전체에 피드백을 보냅니다. 4개 분반 운영 뒤 심화캡스톤 교수진에게 직접 시연했습니다. 2027년 담당 교수 한 분의 수업에 적용이 확정됐고, 후속 회의에서 공통 제출 단계를 기본 프리셋으로 준비하기로 했습니다.",
    role: "팀장·프론트엔드 파트장 / 학생 화면 구현, 관리자 화면 피드백·검수",
    highlights: [
      "학생 화면의 팀 구성·제안서·회의록·발표 자료 제출·상호평가 구현",
      "저장 충돌 시 초안을 보존하고, 편집권한을 넘겨받으면 최신 본문과 버전을 받아야 입력이 열리도록 수정",
      "갤럭시 웨일에서 발표 PDF가 안 열리는 원인을 실기기 원격 디버깅으로 찾고 수정",
      "PR 초안 스킬과 템플릿을 공유해 변경 이유·검증 결과·리뷰 요청을 같은 형식으로 기록",
    ],
    stack: [
      "React",
      "TypeScript",
      "TanStack Router",
      "TanStack Query",
      "Playwright",
      "Vitest",
      "MSW",
    ],
    repo: "https://github.com/kgu-developers/aics-team-project-client",
  },
  {
    id: "4",
    category: "개인 프로젝트",
    period: "2026.03 - 진행 중",
    status: "운영 중",
    title: "SEOJing",
    homeDescription:
      "기존 글 주소를 유지하면서 발행을 앱 배포에서 분리했습니다. 웹 이력서와 블로그에서 함께 쓰는 Paper 컴포넌트도 만들었어요.",
    summary: "기술 블로그와 웹 이력서를 직접 개발하고 운영하는 사이트",
    description:
      "이력서·디자인시스템·기술 블로그를 한 사이트에서 운영합니다. Worker 배포 크기 한도로 글 발행이 막혀 Fastify·PostgreSQL CMS를 만들었고, 기존 글 주소를 유지하면서 발행을 앱 배포에서 분리했습니다.",
    role: "개인 프로젝트 · 기획, 디자인, 개발, 운영",
    highlights: [
      "블로그 주소를 유지하며 포스트잇 이력서를 vinext 홈으로 이관",
      "이력서와 블로그에서 쓰는 Paper 컴포넌트와 예제를 문서화",
      "Fastify·PostgreSQL CMS로 글 발행을 Worker 배포에서 분리",
    ],
    stack: [...new Set(seojingParts.flatMap(({ stack }) => stack))],
    parts: seojingParts,
    repo: "https://github.com/seoJing/SEOJing",
    demo: "/",
  },
  {
    id: "3",
    category: "동아리 프로젝트",
    period: "2025.09 - 진행 중",
    status: "프론트엔드",
    title: "C-Lab Members",
    homeDescription:
      "게시판 탭과 목록·상세를 만들고, 기존 호출부를 바꾸지 않고 공용 무한 스크롤 훅을 모바일 커뮤니티에 맞췄습니다.",
    summary: "커뮤니티·도서관·마이페이지를 이용하는 동아리 회원용 웹앱",
    description:
      "여러 게시판의 글을 모아서 보던 기존 화면을, 게시판을 먼저 고른 뒤 목록과 상세를 읽는 모바일 웹앱으로 옮겼습니다. 커뮤니티·마이페이지·문의를 API에 연결하고, 활동 생성과 관리자 승인 사이의 상태도 정리했습니다.",
    role: "C-Lab CoreTeam · 프론트엔드 개발",
    highlights: [
      "활동 생성과 관리자 승인을 분리하고 생성 직후 승인 대기 상태를 표시",
      "HTTP 200이어도 본문이 success: false이면 입력을 유지하고 오류를 안내",
      "공용 무한 스크롤에 브라우저 뷰포트 기준 감지 옵션을 추가하고 기존 호출부 유지",
    ],
    stack: [
      "React",
      "TypeScript",
      "Vite",
      "React Router",
      "Jotai",
      "Tailwind CSS",
      "Vitest",
    ],
    repo: "https://github.com/kgu-clab/clab-platforms-client",
    demo: "https://clab.page",
  },
  {
    id: "devflow",
    category: "개인 프로젝트",
    period: "2026",
    status: "개인 작업에 사용",
    title: "Devflow",
    summary: "구현 전에 선례를 비교하고 검증 방법을 정하는 작업 흐름",
    homeDescription:
      "여러 팀의 기존 개발 규칙은 그대로 두고, 공개 사례와 저장소의 코드를 비교해 무엇을 가져오고 뺄지 계획에 남깁니다.",
    description:
      "AI가 먼저 제시한 구현안만 놓고 과한지 판단하기 어려웠습니다. 그래서 대상 저장소의 코드와 테스트부터 읽고, 답이 없을 때 공개 사례를 찾아 우리 코드에 필요한 부분만 고르는 흐름을 설계했습니다.",
    role: "개인 워크플로 설계 · 선례 조사 단계와 검수 흐름 구성",
    highlights: [
      "선례, 선택 이유, 확인할 테스트를 작업 계획에 남김",
      "구현과 로컬 검증은 각 저장소 규칙을 따르고, 독립 리뷰에 Claude Code를 사용",
    ],
    stack: ["Hermes", "Claude Code", "Git"],
  },
];

export type Case = {
  id: string;
  title: string;
  tag: string;
  year: string;
  problem: string;
  action: string;
  check: string;
  href: string;
  external?: boolean;
  /** 매칭되는 블로그 글 주소. 글이 아직 없으면 빈 문자열로 두고, 글을 쓰면 URL만 채웁니다. */
  blog: string;
  source?: string;
};

/** 프로젝트에서 문제를 재현하고 고치고 확인한 기록. 마키 갤러리 카드로 쓰입니다. */
export const cases: Case[] = [
  {
    id: "c1",
    title: "저장이 충돌해도 초안은 남기기",
    tag: "OTP",
    year: "2026",
    problem:
      "같은 제안서를 편집하다 잠금이 풀리거나 오래된 화면에서 저장하면, 써 둔 내용이 사라지거나 덮어써졌어요.",
    action:
      "서버 담당자가 섹션 버전을 검사하도록 바꿨고, 저는 충돌 시 초안을 보존하고 권한을 넘겨받을 때 최신 본문·버전을 다시 가져오도록 수정했습니다.",
    check:
      "Chromium에서 충돌 뒤 입력이 남는지 확인했고, 권한 인계는 컴포넌트 테스트로 검증했습니다. 최초 문의자에게도 수정 후 동작을 확인했습니다.",
    blog: "https://seojing.com/blog/kd-team/otp/edit-lock-baseline-freshness",
    href: "/projects/1",
  },
  {
    id: "c2",
    title: "갤럭시 웨일에서 안 열리던 PDF",
    tag: "OTP",
    year: "2026",
    problem:
      "발표 PDF가 갤럭시 웨일에서만 열리지 않았어요. CORS 문제를 해결한 뒤에도 미리보기가 나오지 않았습니다.",
    action:
      "실기기 원격 디버깅으로 PDF.js 워커의 Uint8Array.toHex 호출까지 좁히고 라이브러리 버전을 바꿨습니다.",
    check:
      "해당 API가 없는 Node 환경 회귀 테스트와 실기기 정상 동작을 확인했습니다.",
    blog: "https://seojing.com/blog/kd-team/otp/galaxy-whale-pdfjs-tohex",
    href: "/projects/1",
  },
  {
    id: "c3",
    title: "한글 경로 RSC 500",
    tag: "vinext",
    year: "2026",
    problem:
      "주소창에 직접 입력하면 열리는데, 목록에서 한글 주소의 글을 누르면 .rsc 요청이 500으로 실패했어요.",
    action:
      "X-Vinext-Params 헤더에 한글이 그대로 들어가는 것이 원인임을 좁혀 최소 재현과 수정안 PR을 올렸습니다.",
    check: "메인테이너의 별도 PR로 반영되어 vinext v0.0.35에 포함됐습니다.",
    blog: "",
    href: "https://github.com/cloudflare/vinext/issues/676",
    external: true,
  },
  {
    id: "c4",
    title: "글 본문을 배포에서 분리",
    tag: "SEOJing",
    year: "2026",
    problem:
      "MDX 본문이 Worker 번들에 쌓였어요. 로컬에서 빌드가 끝난 글도 번들 크기 한도에 걸려 발행하지 못했습니다.",
    action:
      "Fastify·PostgreSQL CMS로 본문, 공개 상태, 개정 이력을 분리하고 기존 주소는 유지했습니다.",
    check:
      "기존 주소를 대조하고, 배포 후 공개 글과 비공개 글의 응답을 다시 확인했습니다.",
    blog: "https://seojing.com/blog/seojing/engineering/worker-mdx-deployment-budget",
    href: "/projects/4#blog",
  },
  {
    id: "c5",
    title: "블로그 첫 화면의 전송량 줄이기",
    tag: "SEOJing",
    year: "2026",
    problem:
      "운영 Worker에서 리소스 한도 초과가 발생했습니다. 블로그 목록은 첫 화면부터 많은 카드를 렌더링하고, 이미지도 원본으로 전송하고 있었습니다.",
    action: "이미지를 AVIF로 전송하고 첫 화면 글 카드를 24개로 제한했습니다.",
    check:
      "운영 /blog 전후 표본에서 이미지 전송량은 51.19MB → 0.66MB, DOM 요소는 3,676 → 717개였습니다. 수정 후 표본의 서버 캐시는 예열된 상태였습니다.",
    blog: "https://seojing.com/blog/seojing/engineering/worker-1102-list-rendering-cost",
    href: "/projects/4#blog",
  },
  {
    id: "c6",
    title: "코드 블록 전체보기",
    tag: "SEOJing",
    year: "2026",
    problem: "본문 안에서 긴 코드를 한눈에 읽기 어려웠어요.",
    action:
      "전체 화면으로 열고 Escape 또는 길게 눌러 원래 글로 돌아가는 동작을 추가했습니다.",
    check: "공개 글에서 데스크톱 브라우저 동작을 확인했습니다.",
    blog: "",
    href: "/blog",
  },
  {
    id: "c7",
    title: "검색 노출 설정",
    tag: "SEOJing",
    year: "2026",
    problem:
      "배포 도메인과 사용자 도메인이 서로 다른 문서로 읽힐 수 있었습니다.",
    action:
      "canonical을 seojing.com으로 통일하고 JSON-LD, sitemap, robots, RSS, llms.txt를 같은 기준으로 맞췄습니다.",
    check:
      "공개 응답을 확인해 설정 점검표를 만들었습니다. 검색 순위와 AI 인용 횟수는 이 점검에 포함하지 않았어요.",
    blog: "",
    href: "/projects/4#blog",
  },
  {
    id: "c8",
    title: "활동 생성과 승인 분리",
    tag: "C-Lab",
    year: "2025",
    problem:
      "일반 회원이 활동을 만들 때 화면이 관리자만 할 수 있는 상태 변경까지 요청하고 있었어요.",
    action:
      "생성과 승인을 나누고 승인 대기를 표시했으며, 본문이 success: false이면 실패로 처리했습니다.",
    check:
      "실패 시 입력 유지, 생성 후 승인 대기, 승인 후 모집 중을 로컬 브라우저에서 확인했습니다.",
    blog: "",
    href: "/projects/3",
  },
  {
    id: "c9",
    title: "기존 호출부를 유지한 무한 스크롤",
    tag: "C-Lab",
    year: "2026",
    problem:
      "커뮤니티 목록에서 스크롤을 담당하는 컴포넌트와 데이터를 조회하는 컴포넌트가 달라 기존 훅을 그대로 쓰기 어려웠습니다.",
    action:
      "공용 훅에 뷰포트를 기준으로 감지하는 옵션만 추가해 ref를 여러 층으로 넘기지 않았습니다.",
    check:
      "기존 호출부를 바꾸지 않고 커뮤니티 목록에서 동작을 확인한 뒤 병합했습니다.",
    blog: "",
    source: "https://github.com/kgu-clab/clab-platforms-client/pull/30",
    href: "/projects/3",
  },
  {
    id: "c10",
    title: "본문 폭은 두고 읽기 흐름만 바꾸기",
    tag: "Devflow",
    year: "2026",
    problem:
      "블로그의 문단을 읽기 쉽게 바꾸는 과정에서, AI 초안은 읽기 개선을 확인하기 전에 기존 본문 폭부터 줄였습니다.",
    action:
      "NAVER D2에서 문단·줄 간격을 참고하되 기존 폭은 유지했습니다. 목차는 CMS의 제목과 앵커를 재사용해 본문 밖에 배치했습니다.",
    check:
      "화면 폭별 가로 넘침, 키보드 이동, 스크롤에 따른 목차 표시를 확인했습니다.",
    blog: "",
    source: "https://github.com/seoJing/SEOJing/pull/68",
    href: "/projects/devflow",
  },
];

export const nav = [
  { label: "홈", href: "/#main" },
  { label: "프로필", href: "/#profile-contents" },
  { label: "프로젝트", href: "/#projects" },
  { label: "기록", href: "/#cases" },
];

export const footerCta = {
  headline: { base: "함께 일해 보고 싶어요", hover: "팀 이야기도 듣고 싶어요" },
  lines: ["읽어주셔서 감사합니다.", "어떤 화면을 함께 만들게 될지 궁금해요"],
  chips: [
    { ko: "배우기", en: "Learn", tone: "n1" },
    { ko: "이야기 나누기", en: "Discuss", tone: "n2" },
    { ko: "만들어 보기", en: "Build", tone: "n3" },
    { ko: "확인하기", en: "Check", tone: "n4" },
    { ko: "기록하기", en: "Document", tone: "n5" },
  ],
};

/** `{key}` 자리표시자를 값으로 채웁니다. */
export function fmt(text: string, vars: Record<string, string | number> = {}) {
  return text.replace(/\{(\w+)\}/g, (token, key: string) =>
    Object.hasOwn(vars, key) ? String(vars[key] ?? token) : token,
  );
}

/** 화면에 나오는 UI 문구 모음 (콘텐츠가 아닌 라벨·안내·접근성 문구 포함) */
export const ui = {
  meta: {
    title: "{name} | 프론트엔드 개발자 포트폴리오",
    description:
      "프론트엔드 개발자 {name}입니다. OTP의 수업 도입과 입력 유실 수정, SEOJing 운영, C-Lab 모바일 웹앱과 Devflow 작업 흐름을 소개합니다.",
    project: "{title} | 프로젝트",
    projectFallback: "프로젝트",
  },
  /** 페이지 전환 종이에 적히는 이름 */
  transition: { home: "Home", projects: "Projects" },
  header: {
    homeAria: "홈으로",
    menuAria: "주요 메뉴",
    menuOpen: "Menu",
    menuClose: "Close",
    themeAria: "테마 설정",
    comingSoon: "준비 중",
  },
  hero: {
    srTitle: "SEO Jing · {name} 프론트엔드 개발자 포트폴리오",
  },
  cursor: {
    peel: "끌어서 뜯기",
    hold: "집기",
    drag: "드래그",
    view: "보기",
    go: "이동",
  },
  stickyNote: {
    hint: "끌어서 뜯기",
    restick: "↺ 다시 붙이기",
  },
  placeholder: { slot: "Image slot", aria: "{label} 이미지 자리" },
  profile: {
    label: { no: "01", a: "about me", b: "profile" },
    srTitle: "Profile",
    photoAria: "서진규 이력서 사진",
    download: "이력서 PDF 다운로드",
    downloadPending: "PDF 준비 중",
    careers: "해 온 일",
    awards: "수상 · 활동",
    skills: "기술 스택",
    showNames: "이름 항상 보기",
    skillHighlights: "기술별 사용처",
  },
  projects: {
    label: { no: "02", a: "projects", b: "2025-2026" },
    title: "Projects",
    views: [
      { id: "large", label: "크게 보기" },
      { id: "small", label: "작게 보기" },
      { id: "list", label: "리스트 보기" },
    ],
    viewsAria: "보기 방식",
    role: "역할",
    more: "자세히 보기",
    demo: "사이트 보기",
  },
  cases: {
    label: { no: "03", a: "blog", b: "posts" },
    title: "Blog",
    lead: "새로 배운 기술과 직접 해 본 실험을 블로그에 기록해요.",
    problem: "문제",
    action: "해결",
    check: "확인",
    evidence: "근거 보기 ↗",
    blog: "블로그 글 보기 ↗",
    blogSoon: "블로그 글 준비 중",
    project: "프로젝트 보기",
    comingSoon: "준비 중",
  },
  projectPage: {
    back: "← 프로젝트 목록",
    role: "역할",
    work: "맡아서 한 일",
    cases: "만들면서 마주친 문제",
    repo: "GitHub ↗",
    demo: "사이트 보기 ↗",
    next: "다음: {title} →",
  },
  rail: {
    aria: "섹션 바로가기",
    top: "처음",
    goTo: "{label}로 이동",
    sections: {
      profile: "프로필",
      projects: "프로젝트",
      cases: "기록",
      "footer-wrap": "연락",
    } as Record<string, string>,
  },
  footer: {
    navAria: "주요 페이지",
    copyright: "© 2026 {name}. All rights reserved.",
    top: "Top",
    topHover: "Click",
  },
};
