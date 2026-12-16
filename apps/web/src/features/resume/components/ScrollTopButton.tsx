"use client";

import { ui } from "@/features/resume/content/site";
import { RollButton } from "@app/design-system/motion";
import { scrollToY } from "@/features/resume/lib/lenis";

export function ScrollTopButton({ className = "" }: { className?: string }) {
  return (
    <RollButton
      type="button"
      onClick={() => scrollToY(0)}
      className={className}
      hover={ui.footer.topHover}
    >
      {ui.footer.top}
    </RollButton>
  );
}
