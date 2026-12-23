"use client";

import { useState } from "react";
import {
  awards,
  careers,
  profile,
  skillTabs,
  ui,
} from "@/features/resume/content/site";
import { ScrubText } from "@app/design-system/motion";
import { StackIcon } from "../StackIcon";
import { SectionLabel } from "./SectionLabel";

function ResumePhoto() {
  return (
    <div className="row-start-1 col-start-2 min-w-0 lg:row-span-2">
      <div className="aspect-[4/5] overflow-hidden rounded-lg border-4 border-white bg-app-fg/5 shadow-sm">
        {profile.photo ? (
          <img
            src={profile.photo}
            alt={ui.profile.photoAria}
            className="size-full object-cover"
          />
        ) : (
          <span className="sr-only">{ui.profile.photoAria} 준비 중</span>
        )}
      </div>
      {profile.resumePdf ? (
        <a
          href={profile.resumePdf}
          download
          className="mt-3 block rounded-md border border-app-fg/30 px-2 py-2 text-center text-xs font-semibold hover:bg-app-fg/10 sm:text-sm"
        >
          {ui.profile.download}
        </a>
      ) : (
        <button
          type="button"
          disabled
          title={ui.profile.downloadPending}
          className="mt-3 w-full cursor-not-allowed rounded-md border border-app-fg/15 px-2 py-2 text-xs font-semibold text-app-fg/50 sm:text-sm"
        >
          {ui.profile.download}
        </button>
      )}
    </div>
  );
}

function Skills() {
  const [tab, setTab] = useState<string>();
  const [showNames, setShowNames] = useState(false);
  const cur = skillTabs.find((t) => t.id === tab) ?? skillTabs[0];
  if (!cur) return null;
  return (
    <div>
      <h3 className="mb-3 font-heading text-lg font-bold text-app-primary lg:mb-6 lg:text-xl">
        {ui.profile.skills}
      </h3>
      <div className="mb-6 flex items-end justify-between gap-4 border-b border-app-fg/10">
        <div
          role="tablist"
          className="flex min-w-0 items-end gap-4 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {skillTabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={t.id === cur.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative shrink-0 py-2.5 text-sm font-medium transition-colors lg:text-xl ${t.id === cur.id ? "text-app-fg" : "text-app-fg/50"}`}
            >
              {t.label}
              {t.id === cur.id && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-app-fg" />
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={showNames}
          onClick={() => setShowNames((v) => !v)}
          className="mb-2 flex shrink-0 items-center gap-2 text-sm text-app-fg/70 transition-colors hover:text-app-fg"
        >
          {ui.profile.showNames}
          <span
            aria-hidden="true"
            className={`relative h-5 w-9 rounded-full border transition-colors ${showNames ? "border-app-primary bg-app-primary" : "border-app-fg/40"}`}
          >
            <span
              className={`absolute top-0.5 left-0.5 size-3.5 rounded-full transition-transform ${showNames ? "translate-x-4 bg-white" : "bg-app-fg/60"}`}
            />
          </span>
        </button>
      </div>
      <div role="tabpanel">
        <div className="mb-8 border border-app-fg/15 px-4 py-4 sm:px-5">
          <h4 className="mb-3 font-semibold">{ui.profile.skillHighlights}</h4>
          <ul className="space-y-2 text-[15px] leading-relaxed">
            {cur.highlights.map(([label, detail]) => (
              <li key={label}>
                <strong className="mr-2 font-semibold text-app-primary">
                  {label}
                </strong>
                {detail}
              </li>
            ))}
          </ul>
        </div>
        {/* 스탬프 도장처럼 찍힌 아이콘을 칸 없이 붙여 놓은 그리드. 호버하면 풀 네임이 나옵니다 */}
        <ul className="grid grid-cols-4 border-t border-l border-app-fg/15 sm:grid-cols-6 xl:grid-cols-8">
          {cur.items.map((name) => (
            <li
              key={name}
              className="group relative flex aspect-square items-center justify-center border-r border-b border-app-fg/15"
            >
              <StackIcon
                name={name}
                className={`size-[34%] ${showNames ? "-mt-5" : ""}`}
              />
              <span
                className={`pointer-events-none absolute inset-x-0.5 bottom-1.5 text-center text-[15px] leading-tight font-bold transition-opacity duration-200 group-hover:text-app-primary ${showNames ? "text-app-fg/75 opacity-100" : "text-app-primary opacity-0 group-hover:opacity-100"}`}
              >
                {name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function Profile() {
  return (
    <section
      id="profile"
      className="relative mt-6 flex w-full flex-col gap-4 border-t border-app-fg pt-4 pb-10 break-keep lg:mt-8 lg:gap-6 xl:pb-20"
    >
      <SectionLabel {...ui.profile.label} />
      <h2 className="sr-only">{ui.profile.srTitle}</h2>
      <div id="profile-contents" className="w-full">
        <div className="mb-12 grid grid-cols-[minmax(0,1fr)_minmax(5rem,28%)] items-start gap-x-4 gap-y-6 sm:gap-x-8 lg:mb-20 lg:grid-cols-[minmax(0,1fr)_minmax(11rem,24%)]">
          <div className="col-start-1 row-start-1 min-w-0">
            <ScrubText
              contentKey={profile.tagline.join("\n")}
              className="font-heading text-[clamp(1.25rem,3vw,2.75rem)] leading-tight font-extrabold"
            >
              {profile.tagline.map((line, index) => (
                <span key={index} className="block">
                  {line}
                </span>
              ))}
            </ScrubText>
          </div>
          <ResumePhoto />
          <div className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-1">
            <ScrubText
              contentKey={profile.intro}
              className="mb-8 text-[clamp(0.6875rem,3.45vw,1rem)] leading-relaxed text-current/80"
            >
              {profile.intro.split("\n").map((line, index) => (
                <span key={index} className="block not-first:mt-3">
                  {line}
                </span>
              ))}
            </ScrubText>

            <div className="grid gap-10 xl:grid-cols-2 xl:gap-12">
              <div>
                <h3 className="mb-3 font-heading text-lg font-bold text-app-primary lg:mb-6 lg:text-xl">
                  {ui.profile.careers}
                </h3>
                <ul>
                  {careers.map((c) => (
                    <li
                      key={c.title}
                      className="mb-3 flex flex-col items-start last:mb-0 xl:mb-5"
                    >
                      <span className="font-mono text-[13px] text-current/60">
                        {c.period}
                      </span>
                      <span className="block text-[16px] font-bold 2xl:text-lg">
                        {c.title}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-3 font-heading text-lg font-bold text-app-primary lg:mb-6 lg:text-xl">
                  {ui.profile.awards}
                </h3>
                <ul>
                  {awards.map((a) => (
                    <li
                      key={a.title}
                      className="mb-3 flex flex-col items-start last:mb-0 xl:mb-5"
                    >
                      <span className="font-mono text-[13px] text-current/60">
                        {a.period}
                      </span>
                      <span className="block text-[16px] font-bold 2xl:text-lg">
                        {a.href ? (
                          <a
                            href={a.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline decoration-app-fg/20 underline-offset-4 transition-colors hover:text-app-primary"
                          >
                            {a.title}
                          </a>
                        ) : (
                          a.title
                        )}
                      </span>
                      <span className="text-sm text-current/65">{a.note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
        <Skills />
      </div>
    </section>
  );
}
