import { siteConfig } from "@/shared/config/site";

/**
 * 이력서 문구를 이곳에서 관리합니다. (콘텐츠 + `ui` 화면 문구)
 * - 문구를 고칠 때는 여기만 수정하면 됩니다.
 * - 다국어로 확장할 때는 이 파일을 로케일별(ko/en…)로 나누고 `t()` 가 고르게 하면 됩니다.
 * - `{name}` 같은 자리표시자는 `fmt()` 로 채웁니다.
 *
 * 웹 이력서를 기준으로 관리하고 변경 시 해당 다운로드 PDF도 함께 갱신합니다.
 */
export const profile = {
  name: siteConfig.author.name,
  nameEn: "SEO Jing",
  role: "Frontend Developer",
  tagline: [
    "안녕하세요.",
    "필요한 일을 먼저 찾는",
    "프론트엔드 개발자 서진규입니다.",
  ],
  intro:
    "학과에서 쓰던 강의 운영 시스템에는 팀 프로젝트의 협업 과정이 남지 않았습니다. 학생들이 회의 내용과 역할 분담, 과제 진행 상황을 기록할 수 있는 도구를 학교에 먼저 제안했습니다. 적용할 강의를 정하고 팀원을 모아 서비스를 개발했습니다. 팀장과 프론트엔드 파트장을 맡아 4개 분반 수강생 200여 명을 대상으로 한 학기 동안 운영했습니다. 학생과 교수자의 의견을 직접 듣고 서비스를 개선했고, 교수진에게 시연한 뒤 담당 교수와 2027년 심화캡스톤 수업 도입을 확정했습니다.\n수업 중에는 작은 오류 하나로도 학생이 하던 작업과 강의 진행이 멈출 수 있다는 걸 배웠습니다. AI로 작업 속도를 높이더라도 왜 이 코드가 필요한지, 사용자에게 어떤 영향을 주는지는 제가 설명할 수 있어야 한다고 생각합니다.",
  photo: "/resume/portrait.webp",
  documents: [
    { label: "이력서", href: "/resume/resume.pdf" },
    { label: "포트폴리오", href: "/resume/portfolio.pdf" },
  ],
  typing: "seojing.com",
  email: "tjwlsrb9149@gmail.com",
  links: [
    { label: "GitHub", href: "https://github.com/seoJing" },
    { label: "Blog", href: "/blog" },
    { label: "디자인 시스템", href: "/design-system" },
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
  { period: "2026.06 – 2026.12", title: "OTP · 팀장 겸 프론트엔드 파트장" },
  { period: "2026.03 – 현재", title: "SEOJing · 개인 기술 블로그 개발·운영" },
  { period: "2025.09 – 현재", title: "C-Lab Members · 프론트엔드 개발" },
  {
    period: "2022.03 입학 / 2028.02 졸업 예정",
    title: "경기대학교 컴퓨터공학과",
  },
];

export const awards = [
  {
    period: "2026.05.08 – 05.09",
    title: "KHUTHON 2026 최우수상 · 소음 팀",
    note: "우연히 접한 낯선 문화를 다음 사람에게 전하는 서비스를 기획했습니다. 프론트엔드 화면 디자인과 최종 발표를 맡았습니다.",
    href: "https://thon.khlug.org/about/2026",
  },
  {
    period: "2026.03.02 – 09.02",
    title: "C-Lab 프론트엔드 스터디 리더",
    note: "사전 진단 문제와 단원별 통과 문제를 설계했습니다. HTML, CSS, JavaScript부터 React까지 단계별 교안을 제작했습니다.",
    href: "https://seojing.com/blog/study/clab-26-1/preclass/level1",
  },
  {
    period: "2026.10.10",
    title: "제26회 TOPCIT · 630점",
    note: "소프트웨어 역량검정",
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
        "Figma로 화면을 설계하고 Tailwind CSS와 Vanilla Extract로 반응형 레이아웃과 상태별 스타일을 구현합니다.",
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
      "TanStack Router",
      "TanStack Query",
      "Figma",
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
        "Cloudflare Workers에서 D1에 저장한 공개 글을 조회합니다. GitHub Actions로 배포 후 공개·비공개 글의 응답을 검사합니다.",
      ],
    ],
    items: [
      "Cloudflare Workers",
      "D1",
      "GitHub Actions",
      "Vercel",
      "Fastify",
      "PostgreSQL",
    ],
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
  cover: [headline: string, caption: string];
  image?: { src: string; srcSet?: string; alt: string };
  repo?: string;
  demo?: string;
};

function projectImage(name: string, alt: string) {
  const src = `/resume/projects/${name}.webp`;
  return {
    src,
    srcSet: `/resume/projects/800/${name}.webp 800w, ${src} 1600w`,
    alt,
  };
}

const seojingParts: ProjectPart[] = [
  {
    id: "resume",
    title: "웹 이력서·Paper",
    description:
      "Next.js에서 만든 포스트잇을 vinext로 옮겼습니다. 웹 이력서와 블로그에서 같은 색상·서체와 React 컴포넌트를 쓰도록 Paper 디자인 시스템을 만들었습니다.",
    highlights: [
      "기존 글 주소를 유지하면서 웹 이력서를 vinext 홈으로 옮겼습니다.",
      "3D 포스트잇의 WebGL 렌더링 범위를 종이와 그림자 주변으로 줄였습니다.",
      "이력서의 경력 목록과 기술 탭, 블로그의 글 카드와 본문을 같은 디자인 시스템으로 만들었습니다. 실제 화면에서 쓰는 디자인 토큰을 CSS와 JSON으로 내려받을 수 있습니다.",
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
      "편집기에서 저장한 원고와 수정 이력은 PostgreSQL에 남기고, 발행할 때만 D1의 공개본을 갱신합니다. Worker는 D1에 본문이 없거나 조회에 실패할 때만 Fastify 공개 API를 호출합니다.",
    highlights: [
      "비공개로 바꾼 글이 다시 노출되지 않도록 D1에서 공개 상태를 확인한 뒤에만 캐시를 읽고 씁니다.",
      "목록은 13편씩 보여 주고, 검색창이나 폴더를 열 때만 전체 글 목록을 브라우저에 불러옵니다.",
      "본문과 발표 모드에서 같은 코드 뷰어를 씁니다. 휴대폰에서는 긴 코드를 줄 바꿈으로 읽고, 최근 읽은 글에서 보던 소제목으로 돌아갈 수 있습니다.",
    ],
    stack: [
      "TypeScript",
      "vinext",
      "Cloudflare Workers",
      "D1",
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
    period: "2026.06 – 2026.12",
    status: "4개 분반 운영",
    title: "OTP",
    cover: ["200여 명", "OTP를 도입한 4개 분반의 수강생"],
    image: projectImage(
      "01-otp",
      "OTP 홈에서 제안서 진행 상태와 팀 공지를 확인하는 화면",
    ),
    summary: "팀 프로젝트 협업 기록 도구",
    homeDescription:
      "팀원들이 회의에서 정한 일과 진행 상황을 함께 기록합니다. 한 학기 동안 수강생 200여 명을 대상으로 운영했고, 2027년 심화캡스톤 담당 교수 한 분의 수업에도 도입하기로 했습니다.",
    description:
      "학과 강의 운영 시스템에 팀의 협업 과정이 남지 않아 학교에 OTP(Online Team Project)를 제안했습니다. 적용할 강의를 정하고 팀원을 모아 4개 분반 수강생 200여 명을 대상으로 한 학기 동안 운영했습니다. 교수진에게 시연한 뒤 담당 교수 한 분과 2027년 심화캡스톤 수업 도입을 확정했습니다.",
    role: "팀장 겸 프론트엔드 파트장 · 6명(프론트엔드 2명, 백엔드 4명)",
    highlights: [
      "학생이 회의록을 작성하고 액션 플랜에 담당자와 기한을 지정해 진행 상황을 공유하는 화면을 만들었습니다.",
      "마일스톤에서 팀원 모두가 제안서의 항목별 작성 현황과 교수자 피드백을 확인하도록 했습니다.",
      "제안서·발표 자료 제출과 상호평가를 구현했습니다. PC에서는 발표 자료와 평가표를 나란히 보며 채점합니다.",
      "팀원이 개발한 관리자 화면을 검수하고 학생과 교수자의 의견을 반영했습니다.",
    ],
    stack: [
      "React",
      "TypeScript",
      "Vite",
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
    period: "2026.03 – 현재",
    status: "운영 중",
    title: "SEOJing",
    cover: ["98.7% 감소", "블로그 첫 화면 이미지 전송량 · 전후 각 1회 측정"],
    image: projectImage(
      "02-seojing",
      "고래 삽화가 있는 최신 글과 분야별 목록을 보여 주는 기술 블로그 홈",
    ),
    summary: "개인 기술 블로그와 웹 이력서",
    homeDescription:
      "배포 용량 한도에 막힌 블로그를 CMS로 옮겨, 공유한 교안 주소를 유지하면서 앱 배포 없이 글을 발행할 수 있게 했습니다. 이력서와 블로그에 쓰는 컴포넌트는 Paper에서 직접 만져 보고 비교할 수 있습니다.",
    description:
      "스터디 교안과 개발 기록을 올리는 블로그입니다. 글이 늘면서 배포 용량 한도에 막혀 편집기와 CMS를 만들었습니다. 이력서와 블로그에서 함께 쓰는 React 컴포넌트는 Paper 디자인 시스템으로 관리합니다.",
    role: "기획 · 디자인 · 프론트엔드와 CMS 개발 · 운영",
    highlights: seojingParts.flatMap(({ highlights }) => highlights),
    stack: [...new Set(seojingParts.flatMap(({ stack }) => stack))],
    parts: seojingParts,
    repo: "https://github.com/seoJing/SEOJing",
    demo: "/blog",
  },
  {
    id: "3",
    category: "동아리 프로젝트",
    period: "2025.09 – 현재",
    status: "모바일 PWA",
    title: "C-Lab Members",
    cover: ["더보기 없이", "탭에서 이전 글까지 이어 읽기"],
    image: projectImage(
      "03-clab-members",
      "C-Lab Members 홈 화면과 커뮤니티 공지 목록을 나란히 띄운 휴대폰 두 대",
    ),
    summary: "동아리 회원용 모바일 웹앱",
    homeDescription:
      "게시판별로 최근 글만 보여주던 화면을 탭으로 바꿨습니다. 회원은 공지 탭에서 화면을 옮기지 않고 이전 공지까지 이어서 읽을 수 있습니다.",
    description:
      "기존 앱은 모바일에서 2열 게시판이 한 열로 길게 이어졌습니다. 각 게시판에는 최근 글만 보여서 이전 공지를 읽으려면 ‘더보기’를 눌러야 했습니다. 모바일 PWA로 옮기면서 게시판을 먼저 고르고 그 안에서 글을 탐색하도록 바꿨습니다.",
    role: "C-Lab CoreTeam · 프론트엔드 개발",
    highlights: [
      "기존 앱의 반응형 UI를 보완하고 새 앱에서 커뮤니티·도서관·마이페이지 화면을 구현했습니다.",
      "커뮤니티·마이페이지·문의 기능을 API와 연결했습니다.",
      "공지·자유·질문·정보 탭을 만들고 선택한 게시판에 맞춰 목록과 필터를 표시했습니다.",
    ],
    stack: [
      "React",
      "TypeScript",
      "Vite",
      "React Router",
      "TanStack Query",
      "Jotai",
      "Tailwind CSS",
      "Vitest",
    ],
    repo: "https://github.com/kgu-clab/clab-platforms-client",
    demo: "https://clab.page",
  },
  {
    id: "devflow", // 기존에 공유한 상세 주소 유지
    category: "개인 프로젝트",
    period: "2026",
    status: "개발 도구",
    title: "jing-stack",
    cover: ["어디까지 구현할까?", "공개 코드에서 설계가 필요한 조건 찾기"],
    image: projectImage(
      "04-jing-stack",
      "수정 후 재검토 조건 세 가지를 확인한 Jing Stack 검수 보고서",
    ),
    summary: "개인 AI 개발·검수 워크플로",
    homeDescription:
      "주니어 개발자가 구현 범위를 정하고 오버엔지니어링을 피하도록 돕는 Codex 스킬을 설계했습니다. 비슷한 서비스의 공개 코드를 역공학해 복잡한 설계가 필요한 조건을 찾고, 현재 요구사항과 비교합니다.",
    description:
      "주니어 개발자가 구현 범위를 정하고 오버엔지니어링을 피하도록 돕는 Codex 스킬을 설계했습니다. 원하는 동작을 설명하면 비슷한 서비스의 공개 코드를 역공학해 어떤 입력에서 각 분기가 실행되는지 호출부와 테스트로 확인합니다.",
    role: "워크플로 설계 · 검수 도구 개발",
    highlights: [
      "현재 요구사항과 비교해 재사용할 코드와 제외할 기능을 나누고, 어떤 조건이 생기면 제외한 기능을 다시 검토할지 기록합니다.",
      "Playwright로 조작한 Chrome 탭의 전후 화면과 녹화 영상을 요구사항별로 HTML 보고서에 모았습니다.",
      "외부 리뷰를 선택하면 새 Claude Code 세션에서 Codex의 변경분을 읽기 전용으로 검토합니다.",
      "사용자가 코드 공유 범위와 게시 여부를 따로 정하도록 외부 리뷰와 PR 게시 승인을 분리했습니다.",
    ],
    stack: [
      "Python",
      "JavaScript",
      "Git",
      "Codex",
      "Claude Code",
      "Playwright",
    ],
    repo: "https://github.com/seoJing/jing-stack",
  },
];

export type Case = {
  id: string;
  href: string;
  title: string;
  problem: string;
  action: string;
  check: string;
  links: [label: string, url: string][];
};

export const cases: Case[] = [
  {
    id: "c1",
    href: "/projects/1",
    title: "제안서 저장이 충돌해도 초안 남기기",
    problem:
      "10월 31일, 팀원이 같은 항목을 열면 작성하던 내용이 사라진다는 제보를 받았습니다. 저장 없이 2분이 지나면 잠금이 풀렸고, 편집 권한을 되찾아도 이전 본문이 남았습니다.",
    action:
      "서버 담당자와 항목별 저장에 합의했습니다. 30초마다 잠금을 갱신하고 최신 본문과 버전을 받은 뒤에만 입력을 허용했습니다. 수정한 항목과 기준 버전만 보내면 서버가 잠금 소유자와 버전을 검사합니다. HTTP 409가 오면 초안을 남기고 복구 선택창을 띄웠습니다.",
    check:
      "컴포넌트 테스트 46개가 통과했습니다. Playwright로 충돌 후 초안 유지와 최신본을 읽은 뒤 재저장까지 확인했습니다. 11월 3일에는 제보한 학생과 함께 결과를 확인했습니다.",
    links: [
      [
        "개발 기록",
        "https://seojing.com/blog/kd-team/otp/edit-lock-baseline-freshness",
      ],
      [
        "초안 보존",
        "https://github.com/kgu-developers/aics-team-project-client/pull/126",
      ],
      [
        "권한 인계",
        "https://github.com/kgu-developers/aics-team-project-client/pull/127",
      ],
      [
        "재저장 테스트",
        "https://github.com/kgu-developers/aics-team-project-client/blob/ffac1d528cbbbc11140bdc78cd8a68619c82cfdf/apps/oop/e2e/proposal.spec.ts#L108-L139",
      ],
    ],
  },
  {
    id: "c2",
    href: "/projects/1",
    title: "갤럭시 웨일에서 열리지 않던 발표 자료",
    problem:
      "PC에서 열리는 PDF가 갤럭시 웨일에서는 보이지 않았습니다. S3의 CORS 설정을 고쳐 206 응답을 받은 뒤에도 첫 페이지가 뜨지 않았습니다.",
    action:
      "원격 디버깅으로 PDF.js 5.4.624가 문서 지문을 만들 때 호출한 Uint8Array.prototype.toHex()에서 워커가 멈추는 걸 확인했습니다. 모바일은 이 함수 없이 동작하는 pdfjs-dist 4.10.38로 고정하고 PC 내장 뷰어는 유지했습니다.",
    check:
      "Vitest에서 toHex()를 제거하고 실제 PDF의 페이지 수와 지문을 검증했습니다. 배포 후 같은 갤럭시 웨일에서 발표 자료가 열렸습니다.",
    links: [
      [
        "원격 디버깅 기록",
        "https://seojing.com/blog/kd-team/otp/galaxy-whale-pdfjs-tohex",
      ],
      [
        "수정 PR",
        "https://github.com/kgu-developers/aics-team-project-client/pull/138",
      ],
      [
        "회귀 테스트",
        "https://github.com/kgu-developers/aics-team-project-client/pull/138/files",
      ],
    ],
  },
  {
    id: "c11",
    href: "/projects/1",
    title: "제출했는데 관리자에게는 미제출로 보인 제안서",
    problem:
      "학생이 제안서를 제출했지만 관리자 화면에는 미제출로 표시됐습니다.",
    action:
      "제출 상태 표시를 고치고 강좌 생성부터 학생의 제출, 관리자의 최종 승인까지 두 역할을 오가는 18단계 테스트를 Playwright로 작성했습니다.",
    check: "테스트 서버에서 같은 시나리오가 2회 연속 통과했습니다.",
    links: [
      [
        "관리자·학생 통합 테스트",
        "https://github.com/kgu-developers/aics-team-project-client/pull/74",
      ],
    ],
  },
  {
    id: "c4",
    href: "/projects/4#blog",
    title: "교안 주소를 유지하며 글 발행과 배포 분리하기",
    problem:
      "MDX 본문이 Worker 번들에 포함돼 교안을 추가하자 3 MiB 한도를 넘었습니다. 이미 공유한 교안 주소를 유지해야 했습니다.",
    action:
      "본문과 수정 이력을 CMS로 옮겼습니다. 첫 이전 때 퀴즈와 이미지가 빠져 롤백한 뒤, 기존 주소에서 교안이 온전히 보이는지 확인하고 다시 이전했습니다.",
    check:
      "앱 배포 없이 글을 수정하고 발행할 수 있게 됐습니다. GitHub Actions로 공개 글 173개의 목록과 그중 3개의 본문을 확인했습니다. 비공개 글 2개는 목록에 없었고 직접 접근해도 404를 반환했습니다.",
    links: [
      [
        "배포 용량 분석",
        "https://seojing.com/blog/seojing/engineering/worker-mdx-deployment-budget",
      ],
      [
        "롤백",
        "https://github.com/seoJing/SEOJing/commit/a195a30dddb01b6635877b426ed0f3afba73d9af",
      ],
      ["본문 이전", "https://github.com/seoJing/SEOJing/pull/64"],
      ["배포 검증", "https://github.com/seoJing/SEOJing/pull/66"],
    ],
  },
  {
    id: "c5",
    href: "/projects/4#blog",
    title: "첫 화면 이미지 전송량 98.7% 줄이기",
    problem:
      "첫 화면에 모든 글을 그렸고 카드가 보일 때마다 본문까지 요청했습니다. 이미지 변환 경로가 원본으로 리디렉션되는 것도 확인했습니다.",
    action:
      "최근 글 24개만 표시하고 클릭할 때 본문을 요청하도록 바꿨습니다. 카드 이미지는 AVIF로 전송하고 변환에 실패한 응답은 오래 캐시하지 않도록 했습니다.",
    check:
      "이미지 전송량은 51.19 MB에서 0.66 MB로, 요청은 19건에서 9건으로, DOM 요소는 3,676개에서 717개로 줄었습니다. Chrome 800 × 600에서 브라우저 캐시를 끄고 전후 각 1회 측정했습니다. 수정 후 서버 캐시는 예열된 상태라 LCP 개선율은 계산하지 않았습니다.",
    links: [
      [
        "장애 분석",
        "https://seojing.com/blog/seojing/engineering/worker-1102-list-rendering-cost",
      ],
      ["수정 PR", "https://github.com/seoJing/SEOJing/pull/65"],
      [
        "측정 원본과 캐시 조건",
        "https://github.com/seoJing/SEOJing/blob/main/docs/worker-1102-performance-2026-11-12.md",
      ],
    ],
  },
  {
    id: "c3",
    href: "/projects/4#blog",
    title: "한글 링크를 누를 때만 발생한 500 오류",
    problem:
      "주소창에 한글 경로를 직접 입력하면 열리지만 목록에서 링크를 누르면 RSC 요청이 실패했습니다.",
    action:
      "vinext가 X-Vinext-Params 헤더에 한글을 그대로 넣는 코드를 찾아 재현 방법을 제보하고 수정안을 제출했습니다.",
    check:
      "제가 제출한 수정안과 별개로 메인테이너가 작성한 코드가 v0.0.35에 반영됐습니다.",
    links: [
      [
        "기여 기록",
        "https://seojing.com/blog/SEOJing/vinext-non-ascii-bug-contribution",
      ],
      ["제보", "https://github.com/cloudflare/vinext/issues/676"],
      ["제 수정안", "https://github.com/cloudflare/vinext/pull/678"],
      ["반영된 코드", "https://github.com/cloudflare/vinext/pull/677"],
    ],
  },
  {
    id: "c6",
    href: "/projects/4#blog",
    title: "모바일에서 긴 코드 읽기",
    problem:
      "본문 폭이 좁은 모바일에서는 긴 코드 한 줄을 읽을 때마다 가로로 스크롤해야 했습니다.",
    action: "공통 코드 블록에 가로로 펼쳐 보는 전체보기 기능을 만들었습니다.",
    check:
      "데스크톱 브라우저에서도 공개 글의 코드 전체보기를 열고 Escape로 본문에 돌아오는 동작을 확인했습니다.",
    links: [
      [
        "코드 전체보기",
        "https://seojing.com/blog/SEOJing/mobile-landscape-code-viewer",
      ],
      [
        "디자인 시스템",
        "https://seojing.com/blog/SEOJing/devLog/insight/design-system-tips",
      ],
    ],
  },
  {
    id: "c9",
    href: "/projects/3",
    title: "선택한 게시판에서 이전 글까지 이어 읽기",
    problem:
      "스크롤 영역과 글 목록을 조회하는 컴포넌트가 분리돼 기존 훅을 쓰려면 여러 컴포넌트를 거쳐 ref를 전달해야 했습니다.",
    action:
      "공용 무한 스크롤 훅에 화면 기준으로 목록 끝을 감지하는 useViewport 옵션을 추가했습니다. 다음 페이지가 있고 이미 요청 중이 아닐 때만 글을 더 불러옵니다.",
    check:
      "다른 목록의 호출 방식은 유지했습니다. 회원은 탭을 선택한 뒤 ‘더보기’나 페이지 번호를 누르지 않고 이전 글까지 볼 수 있습니다.",
    links: [
      [
        "모바일 전환 기록",
        "https://seojing.com/blog/clab/coreteam/mobile-webapp-ui-and-api-migration",
      ],
      ["커뮤니티 UI", "https://github.com/kgu-clab/clab-platforms/pull/289"],
      ["API 연동", "https://github.com/kgu-clab/clab-platforms-client/pull/14"],
      [
        "무한 스크롤",
        "https://github.com/kgu-clab/clab-platforms-client/pull/30",
      ],
    ],
  },
  {
    id: "c8",
    href: "/projects/3",
    title: "프로젝트 생성과 관리자 승인 분리하기",
    problem:
      "회원이 프로젝트를 만들 때 관리자만 할 수 있는 상태 변경까지 요청했습니다. HTTP 200으로 돌아온 실패 응답도 성공으로 처리했습니다.",
    action:
      "응답 본문이 success: false이면 입력을 유지하고 오류를 안내했습니다. 생성 직후에는 승인 대기 상태를 표시했습니다.",
    check:
      "로컬 브라우저에서 생성 실패 시 입력이 남고, 관리자가 승인한 뒤에만 모집 신청을 받는지 확인했습니다.",
    links: [
      [
        "생성·모집 수정 PR",
        "https://github.com/kgu-clab/clab-platforms-client/pull/56",
      ],
    ],
  },
  {
    id: "c10",
    href: "/projects/devflow",
    title: "검토한 코드와 게시할 코드가 달라진다면",
    problem:
      "리뷰가 끝난 뒤 코드나 검토 규칙이 바뀌면 이전 통과 기록만으로는 게시할 변경분을 검토했는지 알 수 없습니다.",
    action:
      "변경분과 검토 규칙의 SHA-256 지문을 리뷰 통과 기록에 남기고 게시 직전에 다시 대조하도록 했습니다.",
    check:
      "지문이 다르면 이전 통과 기록을 사용할 수 없고 다시 검토해야 합니다.",
    links: [
      [
        "선례 조사 기준",
        "https://github.com/seoJing/jing-stack/blob/91ce36b6b009febde4789e568142d48179b04e77/skills/jing-stack/references/prior-art.md",
      ],
      [
        "리뷰 통과 기록 테스트",
        "https://github.com/seoJing/jing-stack/blob/91ce36b6b009febde4789e568142d48179b04e77/skills/jing-stack/gate/test_gate.py#L135-L160",
      ],
    ],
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
      "프론트엔드 개발자 {name}입니다. 4개 분반 수강생 200여 명을 대상으로 운영한 OTP, 기술 블로그 SEOJing, C-Lab Members와 개인 개발 도구 jing-stack을 소개합니다.",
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
  profile: {
    label: { no: "01", a: "about me", b: "profile" },
    srTitle: "Profile",
    photoAria: "서진규 이력서 사진",
    download: "PDF 다운로드",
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
