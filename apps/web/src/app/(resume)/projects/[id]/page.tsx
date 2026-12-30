import type { Metadata } from "vinext/shims/metadata";
import { notFound } from "next/navigation";

import { StackRow } from "@/features/resume/components/StackIcon";
import { TransitionLink } from "@/features/resume/components/TransitionLink";
import { cases, fmt, projects, ui } from "@/features/resume/content/site";
import { buildResumeMetadata } from "@/shared/seo/metadata";
import { ProjectCases } from "./ProjectCases";

type ProjectPageProps = { params: Promise<{ id: string }> };

function Highlights({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item, index) => (
        <li
          key={index}
          className="flex items-start gap-2 leading-relaxed md:text-[17px] md:leading-normal"
        >
          <span className="mt-2 size-1 md:mt-2.5 md:size-1.5 shrink-0 rounded-full bg-app-accent" />
          {item}
        </li>
      ))}
    </ul>
  );
}

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }));
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { id } = await params;
  const p = projects.find((x) => x.id === id);
  if (!p) return { title: ui.meta.projectFallback, robots: { index: false } };
  const title = fmt(ui.meta.project, { title: p.title });
  return buildResumeMetadata(
    `${title} | SEOJing`,
    p.summary,
    `/projects/${p.id}`,
    "article",
  );
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { id } = await params;
  const idx = projects.findIndex((x) => x.id === id);
  const p = projects[idx];
  if (!p) notFound();
  const related = cases.filter(
    (c) => c.href.split("#")[0] === `/projects/${p.id}`,
  );
  const next = projects[idx + 1] ?? projects[0] ?? p;

  return (
    <article className="mx-auto w-full max-w-5xl px-5 pt-22 pb-12 text-sm break-keep md:px-7.5 md:pt-32 md:pb-20 md:text-base">
      <TransitionLink
        href="/#projects"
        label={ui.transition.projects}
        className="text-[13px] text-(--sj-color-ink-muted) hover:text-app-primary md:text-sm"
      >
        {ui.projectPage.back}
      </TransitionLink>
      <p className="mt-6 font-mono text-xs text-(--sj-color-ink-muted) md:mt-10 md:text-sm">
        {p.category} · {p.period}
      </p>
      <h1 className="mt-2 font-heading text-4xl font-extrabold md:text-7xl">
        {p.title}
        <span className="text-app-accent">.</span>
      </h1>
      {p.image && (
        <img
          src={p.image.src}
          srcSet={p.image.srcSet}
          sizes="(min-width: 1024px) 964px, (min-width: 768px) calc(100vw - 60px), calc(100vw - 40px)"
          width={1600}
          height={1200}
          alt={p.image.alt}
          className="mt-5 h-auto w-full rounded-xl md:mt-10 md:rounded-[28px] shadow-resume-paper"
        />
      )}

      <p className="mt-5 font-heading text-base font-bold md:mt-10 md:text-xl">
        <span className="mr-2 text-app-accent">—</span>
        {p.summary}
      </p>
      <p className="mt-2 leading-[1.7] md:mt-4 md:text-lg md:leading-relaxed">
        {p.description}
      </p>

      <h2 className="mt-6 mb-1.5 md:mt-12 md:mb-3 font-mono text-xs tracking-wider text-app-fg/70 uppercase">
        {ui.projectPage.role}
      </h2>
      <p className="font-bold">{p.role}</p>

      {p.parts ? (
        <>
          <nav
            aria-label="프로젝트 구성"
            className="mt-6 flex flex-wrap gap-4 md:mt-8"
          >
            {p.parts.map((part) => (
              <a
                className="text-app-primary underline underline-offset-4"
                href={`#${part.id}`}
                key={part.id}
              >
                {part.title}
              </a>
            ))}
          </nav>
          {p.parts.map((part) => (
            <section
              key={part.id}
              id={part.id}
              aria-labelledby={`${part.id}-title`}
              className="mt-7 scroll-mt-22 space-y-3 border-t border-app-fg/15 pt-5 md:mt-10 md:scroll-mt-32 md:space-y-4 md:pt-6"
            >
              <h2
                id={`${part.id}-title`}
                className="font-heading text-lg font-extrabold md:text-3xl"
              >
                {part.title}
              </h2>
              <p className="leading-relaxed">{part.description}</p>
              <Highlights items={part.highlights} />
              <StackRow stack={part.stack} size="size-8 md:size-10" />
              <div className="flex flex-wrap gap-5">
                {part.demo && (
                  <TransitionLink
                    href={part.demo}
                    label={part.title}
                    className="inline-block text-sm font-semibold text-app-primary underline underline-offset-4"
                  >
                    {part.id === "blog" ? "기술 블로그 보기" : "웹 이력서 보기"}
                  </TransitionLink>
                )}
                {part.id === "resume" && (
                  <a
                    className="inline-block text-sm font-semibold text-app-primary underline underline-offset-4"
                    href="/design-system"
                  >
                    Paper 디자인 시스템 보기
                  </a>
                )}
              </div>
            </section>
          ))}
        </>
      ) : (
        <>
          <h2 className="mt-6 mb-2 md:mt-10 md:mb-3 font-mono text-xs tracking-wider text-app-fg/70 uppercase">
            {ui.projectPage.work}
          </h2>
          <Highlights items={p.highlights} />
          <div className="mt-5 md:mt-8">
            <StackRow stack={p.stack} size="size-8 md:size-10" />
          </div>
        </>
      )}

      {related.length > 0 && (
        <>
          <h2 className="mt-9 mb-3 md:mt-14 md:mb-4 font-mono text-xs tracking-wider text-app-fg/70 uppercase">
            {ui.projectPage.cases}
          </h2>
          <div className="grid gap-7 md:grid-cols-2 md:gap-4">
            <ProjectCases>
              {related.map((c) => (
                <article
                  key={c.id}
                  className="min-w-0 border-t border-app-fg/20 pt-5 md:rounded-[22px] md:border md:border-app-fg/10 md:bg-resume-paper md:p-6"
                >
                  <h3 className="font-heading text-[17px] font-extrabold text-balance md:text-xl md:text-wrap">
                    {c.title}
                    <span className="text-app-accent">.</span>
                  </h3>
                  <dl className="mt-4 flex flex-col gap-3 md:text-[15px]">
                    {(
                      [
                        [ui.cases.problem, c.problem],
                        [ui.cases.action, c.action],
                        [ui.cases.check, c.check],
                      ] as const
                    ).map(([k, v]) => (
                      <div key={k} className="md:flex md:gap-3">
                        <dt className="mb-1 text-xs font-semibold text-app-primary md:mb-0 md:w-9 md:shrink-0 md:pt-0.5 md:font-mono md:font-normal md:tracking-widest md:uppercase">
                          {k}
                        </dt>
                        <dd className="min-w-0 leading-[1.7] [overflow-wrap:anywhere] md:leading-relaxed">
                          {v}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-x-4 md:mt-5 md:gap-y-2">
                    {c.links.map(([label, url]) => (
                      <a
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-1.5 text-[13px] font-medium text-app-primary underline underline-offset-4 md:py-0 md:text-sm"
                      >
                        {label} ↗
                      </a>
                    ))}
                  </div>
                </article>
              ))}
            </ProjectCases>
          </div>
        </>
      )}

      <div className="mt-9 flex flex-wrap items-center gap-2 md:mt-14 md:gap-3">
        {p.repo && (
          <a
            href={p.repo}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-app-fg px-3 py-2.5 md:px-5 md:py-2 transition-colors hover:bg-app-fg hover:text-app-bg"
          >
            {ui.projectPage.repo}
          </a>
        )}
        {p.demo && !p.parts && (
          <a
            href={p.demo}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-app-fg px-3 py-2.5 md:px-5 md:py-2 transition-colors hover:bg-app-fg hover:text-app-bg"
          >
            {ui.projectPage.demo}
          </a>
        )}
        <TransitionLink
          href={`/projects/${next.id}`}
          label={next.title}
          className="ml-auto rounded-full bg-app-fg px-3 py-2.5 md:px-5 md:py-2 text-app-bg transition-opacity hover:opacity-85"
        >
          {fmt(ui.projectPage.next, { title: next.title })}
        </TransitionLink>
      </div>
    </article>
  );
}
