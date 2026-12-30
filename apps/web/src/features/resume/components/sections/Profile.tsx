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
import {
  ButtonLink,
  Timeline,
  SkillGrid,
  SectionLabel,
  SectionTabs,
  Switch,
} from "@app/design-system";

function ResumePhoto() {
  return (
    <div className="contents lg:row-span-2 lg:row-start-1 lg:col-start-2 lg:block">
      <div className="row-start-1 col-start-2 aspect-[4/5] overflow-hidden rounded-lg border-4 border-white bg-app-fg/5 shadow-sm">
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
      <div className="col-span-2 grid grid-cols-2 gap-2 lg:mt-3 lg:grid-cols-1">
        {profile.documents.map(({ label, href }) => (
          <ButtonLink
            key={href}
            href={href}
            download={`${profile.name}_${label}.pdf`}
            className="resume-download"
          >
            {label} {ui.profile.download}
          </ButtonLink>
        ))}
      </div>
    </div>
  );
}

function Skills() {
  const [tab, setTab] = useState<string>();
  const [showNames, setShowNames] = useState(false);
  const cur = skillTabs.find((t) => t.id === tab) ?? skillTabs[0];
  if (!cur) return null;
  return (
    <div id="skills" className="scroll-mt-24">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-heading text-lg font-bold text-app-primary lg:text-xl">
          {ui.profile.skills}
        </h3>
        <Switch
          size="sm"
          className="shrink-0 min-h-11"
          checked={showNames}
          onClick={() => setShowNames((v) => !v)}
          label={ui.profile.showNames}
        />
      </div>
      <div className="mb-6 border-b border-app-fg/10">
        <SectionTabs
          label={ui.profile.skills}
          options={skillTabs}
          value={cur.id}
          onChange={setTab}
          layout="wrap"
          panelId="profile-skills"
        />
      </div>
      <div
        role="tabpanel"
        tabIndex={0}
        id="profile-skills"
        aria-labelledby={"profile-skills-" + cur.id}
      >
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
        <SkillGrid
          showNames={showNames}
          items={cur.items.map((name) => ({
            name,
            icon: <StackIcon name={name} />,
          }))}
        />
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
      <SectionLabel
        number={ui.profile.label.no}
        label={ui.profile.label.a}
        end={ui.profile.label.b}
      />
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
            <div className="mb-8 max-w-[var(--sj-reading-measure)] text-[clamp(1rem,3.85vw,1.0625rem)] leading-[var(--sj-reading-leading)] text-[color:var(--sj-color-body)]">
              {profile.intro.split("\n").map((line, index) =>
                line.trim() ? (
                  <p key={index} className="not-first:mt-4">
                    {line}
                  </p>
                ) : null,
              )}
            </div>

            <div className="grid gap-10 xl:grid-cols-2 xl:gap-12">
              <div>
                <h3 className="mb-3 font-heading text-lg font-bold text-app-primary lg:mb-6 lg:text-xl">
                  {ui.profile.careers}
                </h3>
                <Timeline entries={careers} />
              </div>
              <div>
                <h3 className="mb-3 font-heading text-lg font-bold text-app-primary lg:mb-6 lg:text-xl">
                  {ui.profile.awards}
                </h3>
                <Timeline entries={awards} />
              </div>
            </div>
          </div>
        </div>
        <Skills />
      </div>
    </section>
  );
}
