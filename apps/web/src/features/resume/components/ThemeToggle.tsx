"use client";

import { ThemeSwitch } from "@app/design-system";
import { useTheme } from "@app/ui/theme";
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
    <ThemeSwitch
      dark={dark}
      label={ui.header.themeAria}
      onChange={(next) => setTheme(next ? "dark" : "light")}
    />
  );
}
