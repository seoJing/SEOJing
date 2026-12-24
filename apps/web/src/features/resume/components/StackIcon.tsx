import { stackIcons } from "@/features/resume/content/stack-icons";
import type { IconType } from "react-icons";
import {
  LuBot,
  LuBug,
  LuCircuitBoard,
  LuDatabase,
  LuFileText,
  LuFlaskConical,
  LuGitFork,
  LuKeyboard,
  LuListChecks,
  LuMouse,
  LuPackage,
  LuPawPrint,
  LuRoute,
  LuTheater,
} from "react-icons/lu";
import {
  SiFigma,
  SiGithubactions,
  SiGsap,
  SiPython,
  SiOllama,
  SiOpenai,
  SiReactrouter,
  SiWebgl,
} from "react-icons/si";

const symbolIcons: Record<string, IconType> = {
  D1: LuDatabase,
  Figma: SiFigma,
  "GitHub Actions": SiGithubactions,
  Python: SiPython,
  vinext: LuRoute,
  Jotai: LuFlaskConical,
  Zustand: LuPawPrint,
  "PDF.js": LuFileText,
  Playwright: LuTheater,
  MSW: LuBug,
  Codex: SiOpenai,
  OpenClaw: LuBot,
  하네스: LuCircuitBoard,
  Ollama: SiOllama,
  Laya: LuGitFork,
  Jev: LuListChecks,
  "React Router": SiReactrouter,
  GSAP: SiGsap,
  Lenis: LuMouse,
  WebGL: SiWebgl,
  Tiptap: LuKeyboard,
};

export function hasStackIcon(name: string) {
  return Object.hasOwn(stackIcons, name) || Object.hasOwn(symbolIcons, name);
}
export function StackIcon({
  name,
  className = "size-8",
}: {
  name: string;
  className?: string;
}) {
  const d = Object.hasOwn(stackIcons, name) ? stackIcons[name] : undefined;
  if (d)
    return (
      <svg
        viewBox="0 0 24 24"
        role="img"
        aria-label={name}
        className={`${className} fill-app-fg/70 transition-[fill,transform] duration-300 group-hover:-translate-y-1 group-hover:fill-app-primary`}
      >
        <path d={d} />
      </svg>
    );
  const Icon =
    (Object.hasOwn(symbolIcons, name) ? symbolIcons[name] : undefined) ??
    LuPackage;
  return (
    <Icon
      role="img"
      aria-label={name}
      className={`${className} text-app-fg/70 transition-[color,transform] duration-300 group-hover:-translate-y-1 group-hover:text-app-primary`}
    />
  );
}

/** 프로젝트 카드용 스택 줄: 아이콘만 나열하고, 호버하면 이름이 팝오버로 뜬다. */
export function StackRow({
  stack,
  size = "size-9",
}: {
  stack: string[];
  size?: string;
}) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-3">
      {stack.map((name) => (
        <li key={name} className="group relative flex">
          <StackIcon name={name} className={size} />
          <span
            role="tooltip"
            className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 translate-y-1 rounded-full bg-app-fg px-3 py-1 text-[13px] font-medium whitespace-nowrap text-app-bg opacity-0 max-sm:w-max max-sm:max-w-[4.5rem] max-sm:rounded-lg max-sm:px-1 max-sm:text-center max-sm:whitespace-normal max-sm:[overflow-wrap:anywhere] shadow-resume-paper transition-[opacity,transform] duration-200 group-hover:translate-y-0 group-hover:opacity-100"
          >
            {name}
          </span>
        </li>
      ))}
    </ul>
  );
}
