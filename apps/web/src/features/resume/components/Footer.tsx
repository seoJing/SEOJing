import {
  fmt,
  footerCta,
  nav,
  profile,
  projects,
  ui,
} from "@/features/resume/content/site";
import { ContactNote } from "./ContactNote";
import { Reveal, RollText } from "@app/design-system/motion";
import { ScrollTopButton } from "./ScrollTopButton";
import { TransitionLink } from "./TransitionLink";

const TONE_HOVER: Record<string, string> = {
  n1: "hover:bg-note-1 hover:text-[#25231f]",
  n2: "hover:bg-note-2 hover:text-[#25231f]",
  n3: "hover:bg-note-3 hover:text-[#25231f]",
  n4: "hover:bg-note-4 hover:text-[#25231f]",
  n5: "hover:bg-note-5 hover:text-[#25231f]",
};

const chip =
  "group relative flex w-[calc(50%-0.375rem)] items-center justify-center rounded-full border border-app-fg/30 px-8 py-3 text-lg font-medium transition-colors sm:w-[calc(33%-0.5rem)] lg:flex-1 resume-dark:border-app-fg/40";

export function Footer() {
  return (
    <div
      id="footer-wrap"
      className="relative mt-20 h-full w-full border-t border-app-fg/20 bg-app-fg/2 py-10 resume-dark:border-app-fg/30"
    >
      <footer className="relative w-full px-5 md:px-7.5 lg:px-18 3xl:mx-auto 3xl:max-w-480">
        <Reveal className="flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between lg:py-16">
          <p className="mb-2 flex-1 font-heading text-2xl leading-tight font-bold sm:text-3xl md:mb-0 lg:text-4xl">
            <span className="group block w-fit">
              <RollText hover={footerCta.headline.hover}>
                {footerCta.headline.base}
              </RollText>
            </span>
            {footerCta.lines.map((l, i) => (
              <span key={i} className="block">
                {l}
                {i === footerCta.lines.length - 1 && (
                  <span className="text-app-accent">.</span>
                )}
              </span>
            ))}
          </p>
          <ContactNote email={profile.email} />
        </Reveal>

        <div className="flex flex-wrap items-center gap-3 border-b border-app-fg/20 pt-0 pb-5 md:pt-10 md:pb-10 resume-dark:border-app-fg/30">
          {footerCta.chips.map((c) => {
            const hover = Object.hasOwn(TONE_HOVER, c.tone)
              ? TONE_HOVER[c.tone]
              : undefined;
            return (
              <div key={c.en} className={hover ? `${chip} ${hover}` : chip}>
                <RollText hover={c.en}>{c.ko}</RollText>
              </div>
            );
          })}
          <ScrollTopButton
            className={`${chip} hover:bg-app-fg hover:text-app-bg`}
          />
        </div>

        <div className="flex flex-col gap-5 py-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <img
              src="/resume/logo.png"
              alt=""
              width={28}
              height={28}
              className="size-7 rounded-md bg-white object-contain"
            />
            <p className="text-sm text-(--sj-color-ink-muted)">
              {fmt(ui.footer.copyright, { name: profile.nameEn })}
            </p>
            <ul className="flex flex-wrap items-center gap-3 sm:ml-2">
              {profile.socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center font-mono text-[11px] tracking-[0.14em] text-(--sj-color-ink-muted) uppercase transition-colors hover:text-app-fg"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <nav
            aria-label={ui.footer.navAria}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-(--sj-color-ink-muted) lg:justify-end [&_a]:inline-flex [&_a]:min-h-9 [&_a]:min-w-7 [&_a]:items-center"
          >
            <TransitionLink
              href="/"
              label={ui.transition.home}
              className="shrink-0 underline-offset-4 transition-colors duration-200 hover:text-app-fg hover:underline"
            >
              {nav[0]?.label ?? ui.transition.home}
            </TransitionLink>
            {projects.map((p) => (
              <TransitionLink
                key={p.id}
                href={`/projects/${p.id}`}
                label={p.title}
                className="shrink-0 underline-offset-4 transition-colors duration-200 hover:text-app-fg hover:underline"
              >
                {p.title}
              </TransitionLink>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
