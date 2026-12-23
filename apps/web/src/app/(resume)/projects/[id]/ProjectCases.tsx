"use client";

import { Children, useSyncExternalStore, type ReactNode } from "react";
import { StickyNote } from "@/features/resume/components/StickyNote";

const desktop = "(min-width: 48rem)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(desktop);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function ProjectCases({ children }: { children: ReactNode }) {
  const showNotes = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(desktop).matches,
    () => false,
  );

  if (!showNotes) return children;
  return Children.map(children, (child) => (
    <StickyNote radius="22px">{child}</StickyNote>
  ));
}
