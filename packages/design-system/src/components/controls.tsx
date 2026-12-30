"use client";

import { useEffect, useRef } from "react";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { cx } from "./cx.js";
import { TabButton, Tabs } from "./tabs.js";

export interface IconActionProps extends Omit<
  ComponentPropsWithRef<"button">,
  "aria-label"
> {
  label: string;
  size?: "sm" | "md" | "lg";
  variant?: "solid" | "outline" | "ghost";
}

export function IconAction({
  label,
  className,
  size = "md",
  variant = "ghost",
  type = "button",
  children,
  ...props
}: IconActionProps) {
  return (
    <button
      type={type}
      className={cx(
        "sj-icon-action",
        "sj-icon-action--" + size,
        "sj-icon-action--" + variant,
        className,
      )}
      title={label}
      aria-label={label}
      {...props}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}

export interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<{ id: T; label: ReactNode }>;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: ChoiceProps<T>) {
  return (
    <div className="sj-segments" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Automatic activation for an immediately available panel. */
export function SectionTabs<T extends string>({
  label,
  options,
  value,
  onChange,
  panelId,
  layout = "scroll",
}: ChoiceProps<T> & { panelId: string; layout?: "wrap" | "scroll" }) {
  return (
    <Tabs aria-label={label} className="sj-section-tabs" data-layout={layout}>
      {options.map(({ id, label }, index) => (
        <TabButton
          key={id}
          id={panelId + "-" + id}
          tabIndex={id === value ? 0 : -1}
          aria-controls={panelId}
          selected={id === value}
          onClick={() => onChange(id)}
          onKeyDown={(event) => {
            const count = options.length;
            const next = {
              ArrowLeft: (index - 1 + count) % count,
              ArrowRight: (index + 1) % count,
              Home: 0,
              End: count - 1,
            }[event.key];
            if (next === undefined) return;
            event.preventDefault();
            const target = options[next]!;
            onChange(target.id);
            document.getElementById(panelId + "-" + target.id)?.focus();
          }}
        >
          {label}
        </TabButton>
      ))}
    </Tabs>
  );
}

export function ThemeSwitch({
  label,
  dark,
  onChange,
}: {
  label: string;
  dark: boolean;
  onChange: (dark: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={label}
      className="sj-theme-switch"
      onClick={() => onChange(!dark)}
    >
      <span aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          width="15"
          height="15"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          {dark ? (
            <path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z" />
          ) : (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5" />
            </>
          )}
        </svg>
      </span>
    </button>
  );
}

/** A navigation list of ordinary links. Unlike SectionTabs, each item opens its own URL. */
export function LinkStrip({
  children,
  label,
  className,
}: {
  children: ReactNode;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = ref.current!;
    function edges() {
      const before = nav.scrollLeft > 2;
      const after = nav.scrollWidth - nav.clientWidth - nav.scrollLeft > 2;
      nav.dataset.overflow = before
        ? after
          ? "both"
          : "start"
        : after
          ? "end"
          : "none";
    }
    function locate() {
      const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (active) {
        const bounds = nav.getBoundingClientRect();
        const item = active.getBoundingClientRect();
        if (item.right > bounds.right - 12 || item.left < bounds.left + 12)
          nav.scrollLeft +=
            item.left - bounds.left - (bounds.width - item.width) / 2;
      }
      edges();
    }
    locate();
    const resize =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(locate);
    resize?.observe(nav);
    nav.addEventListener("scroll", edges, { passive: true });
    return () => {
      resize?.disconnect();
      nav.removeEventListener("scroll", edges);
    };
  }, [children]);
  return (
    <nav
      ref={ref}
      className={cx("sj-link-strip", className)}
      aria-label={label}
    >
      {children}
    </nav>
  );
}
