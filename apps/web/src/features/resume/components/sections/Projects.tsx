"use client";

import { useEffect, useState } from "react";
import { projects, ui } from "@/features/resume/content/site";
import { ScrollTrigger } from "@app/design-system/motion/gsap";
import { Placeholder } from "../Placeholder";
import { Reveal, RollText, SplitReveal } from "@app/design-system/motion";
import { StackRow } from "../StackIcon";
import { TransitionLink } from "../TransitionLink";
import { SectionLabel } from "./SectionLabel";

type View = "large" | "small" | "list";
const VIEWS = ui.projects.views as { id: View; label: string }[];

export function Projects() {
  const [view, setView] = useState<View>("large");

  // 보기 방식이 바뀌면 섹션 높이가 달라지므로, 아래 섹션들의 스크롤 트리거 위치를 다시 계산한다
  // (안 하면 처음 전환 때 옛 높이 기준이라 아래 Cases·Contact가 나타나지 않는다)
  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [view]);

  return (
    <Reveal
      id="projects"
      className="relative mt-20 flex w-full flex-col gap-10 border-t border-app-fg pt-4 pb-10 break-keep xl:gap-20 xl:pt-8 xl:pb-20"
    >
      <SectionLabel {...ui.projects.label} />
      <SplitReveal
        contentKey={ui.projects.title}
        className="font-heading text-[40px] leading-none font-extrabold sm:text-[60px] md:text-[80px] xl:text-9xl"
      >
        {ui.projects.title}
        <span className="text-app-accent">.</span>
      </SplitReveal>

      <div className="flex justify-end">
        <div
          role="group"
          aria-label={ui.projects.viewsAria}
          className="inline-flex overflow-hidden rounded-full border border-app-fg/20"
        >
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              onClick={() => setView(v.id)}
              className={`px-4 py-2 text-xs font-medium transition-colors ${view === v.id ? "bg-app-fg text-app-bg" : "hover:bg-app-fg/10"}`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={
          view === "small"
            ? "grid gap-x-8 md:grid-cols-2 xl:grid-cols-3"
            : "w-full"
        }
      >
        {projects.map((p, idx) => (
          <article
            key={p.id}
            className={`flex w-full flex-col gap-8 border-t border-app-fg/20 py-10 first:border-t-0 xl:py-16 ${
              view === "large"
                ? "md:flex-row xl:gap-16"
                : view === "small"
                  ? ""
                  : "md:flex-row md:items-center md:py-6 xl:py-8"
            }`}
          >
            <div
              className={
                view === "large"
                  ? "w-full shrink-0 md:w-[58%]"
                  : view === "list"
                    ? "hidden"
                    : "w-full"
              }
            >
              <TransitionLink
                label={p.title}
                href={`/projects/${p.id}`}
                data-cursor={ui.cursor.view}
                className="group relative block aspect-4/3 w-full cursor-none overflow-hidden rounded-[22px] shadow-resume-paper"
              >
                <div className="h-full w-full transition-transform duration-700 group-hover:scale-105">
                  {p.image ? (
                    <img
                      src={p.image.src}
                      srcSet={p.image.srcSet}
                      sizes="auto, (min-width: 1280px) 752px, (min-width: 768px) 58vw, 100vw"
                      width={1600}
                      height={1200}
                      alt={p.image.alt}
                      loading="lazy"
                      className="size-full bg-resume-paper object-contain"
                    />
                  ) : (
                    <Placeholder
                      label={p.title}
                      cover={p.cover}
                      tone={idx * 2}
                    />
                  )}
                </div>
              </TransitionLink>
            </div>

            <div
              className={`flex min-w-0 flex-col justify-center gap-5 md:gap-6 ${view === "large" ? "md:flex-1" : "w-full"}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-app-primary/12 px-2.5 py-1 text-xs font-semibold text-app-primary lg:text-[15px]">
                  {p.category}
                </span>
                <span className="inline-flex items-center rounded-full border border-current/20 px-2.5 py-1 text-xs font-semibold lg:text-[15px]">
                  {p.status}
                </span>
              </div>
              <h3 className="font-heading text-4xl leading-tight font-extrabold lg:text-5xl xl:text-6xl">
                <TransitionLink
                  label={p.title}
                  href={`/projects/${p.id}`}
                  className="py-2 transition-colors duration-200 hover:text-app-primary"
                >
                  {p.title}
                  <span className="text-app-accent">.</span>
                </TransitionLink>
              </h3>
              {view !== "list" && (
                <div>
                  <p className="mb-3 flex text-lg leading-snug font-bold lg:text-xl">
                    <span className="mr-2 text-app-accent">—</span>
                    {p.summary}
                  </p>
                  <p className="text-[15px] leading-relaxed text-app-fg/85">
                    {p.homeDescription}
                  </p>
                </div>
              )}
              {view === "large" && (
                <div>
                  <p className="mb-2 font-mono text-xs tracking-wider text-app-fg/60 uppercase">
                    {ui.projects.role}
                  </p>
                  <p className="text-[15px] leading-relaxed text-app-fg/85">
                    {p.role}
                  </p>
                </div>
              )}
              <StackRow stack={p.stack} />
              <div className="flex flex-wrap gap-3 pt-1">
                <TransitionLink
                  label={p.title}
                  href={`/projects/${p.id}`}
                  className="group relative inline-flex items-center justify-center overflow-hidden rounded-full border border-app-fg px-5 py-2"
                >
                  <span className="absolute inset-0 translate-y-full bg-app-fg transition-transform duration-300 group-hover:translate-y-0" />
                  <span className="relative group-hover:text-app-bg">
                    <RollText>{ui.projects.more}</RollText>
                  </span>
                </TransitionLink>
                {p.demo && (
                  <a
                    href={p.demo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center justify-center rounded-full border border-app-fg/30 px-5 py-2 transition-colors hover:border-app-fg"
                  >
                    <RollText>{ui.projects.demo}</RollText>
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </Reveal>
  );
}
