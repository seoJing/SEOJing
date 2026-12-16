"use client";

import { useTheme } from "@app/ui";
import { useSyncExternalStore } from "react";
import { ui } from "@/features/resume/content/site";

const subscribe = () => () => {};

/** 알약형 스위치. 손잡이가 슬라이드하며 해/달 아이콘이 바뀝니다. */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const dark = mounted && resolvedTheme === "dark";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={ui.header.themeAria}
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="relative flex h-7 w-16 cursor-pointer items-center rounded-full border-2 border-current/70 px-1 outline-none transition-colors duration-500 focus-visible:ring-2 focus-visible:ring-app-primary"
    >
      <span
        aria-hidden="true"
        className="flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border bg-white text-[11px] leading-none text-black shadow-lg transition-transform duration-500 ease-[cubic-bezier(.68,-.55,.27,1.55)]"
        style={{ transform: `translateX(${dark ? 32 : 0}px)` }}
      >
        {mounted ? (dark ? "☾" : "☀") : ""}
      </span>
    </button>
  );
}
