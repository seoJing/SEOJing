import type { Metadata } from "vinext/shims/metadata";
import { notFound } from "next/navigation";

import { Placeholder } from "@/features/resume/components/Placeholder";
import { StackRow } from "@/features/resume/components/StackIcon";
import { StickyNote } from "@/features/resume/components/StickyNote";
import { TransitionLink } from "@/features/resume/components/TransitionLink";
import { cases, fmt, projects, ui } from "@/features/resume/content/site";
import { buildResumeMetadata } from "@/shared/seo/metadata";

function Highlights({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item, index) => (
        <li key={index} className="flex items-start gap-2 text-[17px]">
          <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-app-accent" />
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
}: PageProps<"/projects/[id]">): Promise<Metadata> {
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

export default async function ProjectPage({
  params,
}: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const idx = projects.findIndex((x) => x.id === id);
  const p = projects[idx];
  if (!p) notFound();
  const related = cases.filter(
    (c) => c.href.split("#")[0] === `/projects/${p.id}`,
  );
  const next = projects[idx + 1] ?? projects[0] ?? p;

  return (
    <article className="mx-auto w-full max-w-5xl px-5 pt-32 pb-20 break-keep md:px-7.5">
      <TransitionLink
        href="/#projects"
        label={ui.transition.projects}
        className="text-sm text-app-fg/60 hover:text-app-primary"
      >
        {ui.projectPage.back}
      </TransitionLink>
      <p className="mt-10 font-mono text-sm text-app-fg/60">
        {p.category} · {p.period}
      </p>
      <h1 className="mt-2 font-heading text-5xl font-extrabold md:text-7xl">
        {p.title}
        <span className="text-app-accent">.</span>
      </h1>
      <div className="mt-10 aspect-video overflow-hidden rounded-[28px] shadow-resume-paper">
        <Placeholder label={p.title} tone={idx * 2} />
      </div>

      <p className="mt-10 font-heading text-xl font-bold">
        <span className="mr-2 text-app-accent">—</span>
        {p.summary}
      </p>
      <p className="mt-4 text-lg leading-relaxed">{p.description}</p>

      <h2 className="mt-12 mb-3 font-mono text-xs tracking-wider text-app-fg/70 uppercase">
        {ui.projectPage.role}
      </h2>
      <p className="font-bold">{p.role}</p>

      {p.parts ? (
        <>
          <nav aria-label="프로젝트 구성" className="mt-8 flex flex-wrap gap-4">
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
              className="mt-10 scroll-mt-32 space-y-4 border-t border-app-fg/15 pt-6"
            >
              <h2
                id={`${part.id}-title`}
                className="font-heading text-3xl font-extrabold"
              >
                {part.title}
              </h2>
              <p className="leading-relaxed">{part.description}</p>
              <Highlights items={part.highlights} />
              <StackRow stack={part.stack} size="size-10" />
              {part.demo && (
                <TransitionLink
                  href={part.demo}
                  label={part.title}
                  className="inline-block text-sm font-semibold text-app-primary underline underline-offset-4"
                >
                  {part.id === "blog" ? "기술 블로그 보기" : "웹 이력서 보기"}
                </TransitionLink>
              )}
            </section>
          ))}
        </>
      ) : (
        <>
          <h2 className="mt-10 mb-3 font-mono text-xs tracking-wider text-app-fg/70 uppercase">
            {ui.projectPage.work}
          </h2>
          <Highlights items={p.highlights} />
          <div className="mt-8">
            <StackRow stack={p.stack} size="size-10" />
          </div>
        </>
      )}

      {related.length > 0 && (
        <>
          <h2 className="mt-14 mb-4 font-mono text-xs tracking-wider text-app-fg/70 uppercase">
            {ui.projectPage.cases}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {related.map((c) => (
              <StickyNote key={c.id} radius="22px">
                <article className="rounded-[22px] border border-app-fg/10 bg-resume-paper p-6">
                  <h3 className="font-heading text-xl font-extrabold">
                    {c.title}
                    <span className="text-app-accent">.</span>
                  </h3>
                  <dl className="mt-4 flex flex-col gap-3 text-[15px]">
                    {(
                      [
                        [ui.cases.problem, c.problem],
                        [ui.cases.action, c.action],
                        [ui.cases.check, c.check],
                      ] as const
                    ).map(([k, v]) => (
                      <div key={k} className="flex gap-3">
                        <dt className="w-9 shrink-0 pt-0.5 font-mono text-xs tracking-widest text-app-primary uppercase">
                          {k}
                        </dt>
                        <dd className="leading-relaxed">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  {(c.blog || c.source) && (
                    <a
                      href={c.blog || c.source}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-block text-sm font-medium text-app-primary underline underline-offset-4"
                    >
                      {c.blog ? ui.cases.blog : ui.cases.evidence}
                    </a>
                  )}
                </article>
              </StickyNote>
            ))}
          </div>
        </>
      )}

      <div className="mt-14 flex flex-wrap gap-3">
        {p.repo && (
          <a
            href={p.repo}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-app-fg px-5 py-2 transition-colors hover:bg-app-fg hover:text-app-bg"
          >
            {ui.projectPage.repo}
          </a>
        )}
        {p.demo && !p.parts && (
          <a
            href={p.demo}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-app-fg px-5 py-2 transition-colors hover:bg-app-fg hover:text-app-bg"
          >
            {ui.projectPage.demo}
          </a>
        )}
        <TransitionLink
          href={`/projects/${next.id}`}
          label={next.title}
          className="ml-auto rounded-full bg-app-fg px-5 py-2 text-app-bg transition-opacity hover:opacity-85"
        >
          {fmt(ui.projectPage.next, { title: next.title })}
        </TransitionLink>
      </div>
    </article>
  );
}
