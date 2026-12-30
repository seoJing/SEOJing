import { cx } from "./cx.js";
import type { HTMLAttributes } from "react";

export type BadgeTone = "neutral" | "success" | "warning" | "danger";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cx(
        "sj-badge",
        tone !== "neutral" && `sj-badge--${tone}`,
        className,
      )}
      {...props}
    />
  );
}
