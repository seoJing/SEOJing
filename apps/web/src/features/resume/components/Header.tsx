"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { nav, profile, ui } from "@/features/resume/content/site";
import { RollText } from "@app/design-system/motion";
import { ThemeToggle } from "./ThemeToggle";
import { TransitionLink } from "./TransitionLink";

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <img
        src="/resume/logo.png"
        alt=""
        width={32}
        height={32}
        className="size-8 rounded-md bg-white object-contain"
      />
      <span className="font-heading text-lg font-bold tracking-tight">
        {profile.nameEn}
      </span>
    </span>
  );
}

/**
 * 홈과 디자인시스템은 로고·사이트 링크·테마가 왼쪽, 섹션 메뉴가 오른쪽입니다.
 */
export function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const useHomeOrder =
    isHome ||
    pathname === "/design-system" ||
    pathname.startsWith("/design-system/");
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  // 홈에서는 히어로가 보이는 동안 투명하고, 본문(절벽)이 헤더까지 올라오면 반투명 흰색이 된다
  const [covered, setCovered] = useState(false);
  const solid = !isHome || covered;

  useEffect(() => {
    if (!isHome) return;
    let raf = 0;
    const check = () => {
      raf = 0;
      const top = document
        .querySelector("#contents")
        ?.getBoundingClientRect().top;
      setCovered(top !== undefined && top <= 64);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isHome]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      setOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const menu = nav.slice(1);

  const links = profile.links.map((l) =>
    l.disabled ? (
      <span
        key={l.label}
        role="link"
        aria-disabled="true"
        title={ui.header.comingSoon}
        className="group hidden cursor-not-allowed text-sm font-medium text-app-fg/35 sm:inline-block"
      >
        <RollText hover={ui.header.comingSoon}>{l.label}</RollText>
      </span>
    ) : (
      <a
        key={l.label}
        href={l.href}
        target={l.href.startsWith("/") ? undefined : "_blank"}
        rel={l.href.startsWith("/") ? undefined : "noopener noreferrer"}
        className="group hidden text-sm font-medium text-app-fg/60 transition-colors hover:text-app-fg sm:inline-block"
      >
        <RollText>{l.label}</RollText>
      </a>
    ),
  );

  const menuList = (
    <ul className="flex items-center gap-4">
      {menu.map((n) => (
        <li key={n.href}>
          <TransitionLink
            href={n.href}
            label={n.label}
            className="text-sm font-medium text-app-fg/60 transition-colors hover:text-app-fg"
          >
            {n.label}
          </TransitionLink>
        </li>
      ))}
    </ul>
  );

  return (
    <div
      id="header-wrap"
      className={`fixed top-0 z-50 h-16 w-full border-b px-5 text-app-fg transition-[background-color,border-color,backdrop-filter] duration-300 md:px-7.5 lg:px-18 ${
        solid
          ? "border-app-fg/5 bg-white/55 backdrop-blur-xl resume-dark:bg-black/35"
          : "border-transparent bg-transparent"
      }`}
    >
      <header
        id="header"
        className="flex h-full items-center justify-between gap-2"
      >
        <nav
          className="hidden items-center gap-6 lg:flex"
          aria-label={ui.header.menuAria}
        >
          <TransitionLink
            href={isHome ? "/#main" : "/"}
            label={ui.transition.home}
            aria-label={ui.header.homeAria}
            className="flex items-center"
          >
            <Logo />
          </TransitionLink>
          {useHomeOrder ? (
            <div className="flex items-center gap-5">
              {links}
              <ThemeToggle />
            </div>
          ) : (
            menuList
          )}
        </nav>
        <TransitionLink
          href={isHome ? "/#main" : "/"}
          label={ui.transition.home}
          aria-label={ui.header.homeAria}
          className="lg:hidden"
        >
          <Logo />
        </TransitionLink>
        <div className="flex shrink-0 items-center gap-5 pr-16 lg:pr-0">
          {useHomeOrder && (
            <nav className="hidden lg:block" aria-label={ui.header.menuAria}>
              {menuList}
            </nav>
          )}
          <div
            className={`items-center gap-5 ${useHomeOrder ? "flex lg:hidden" : "flex"}`}
          >
            {links}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <button
        type="button"
        ref={menuButton}
        aria-expanded={open}
        aria-controls="side-nav"
        onClick={() => setOpen((v) => !v)}
        className={`group absolute top-5 right-5 z-30 block text-[16px] transition-colors md:right-7.5 lg:hidden ${open ? "text-app-bg" : ""}`}
      >
        <RollText>{open ? ui.header.menuClose : ui.header.menuOpen}</RollText>
        <span
          aria-hidden="true"
          className={`ml-1 inline-block transition-transform duration-600 ${open ? "rotate-360" : ""}`}
        >
          +
        </span>
      </button>

      {/* 모바일 사이드 내비. 왼쪽 가장자리는 타원으로 둥글게. */}
      <aside
        id="side-nav"
        inert={!open}
        className={`fixed top-0 right-0 z-20 h-screen w-[min(450px,100vw)] bg-app-fg tracking-wider text-app-bg transition-transform duration-700 ease-[cubic-bezier(.76,0,.24,1)] lg:hidden ${
          open ? "translate-x-0" : "translate-x-[135%]"
        }`}
      >
        <div className="pointer-events-none absolute top-0 left-px h-full w-24 -translate-x-full overflow-hidden">
          <div className="absolute top-1/2 left-1/2 h-[150%] w-[775%] -translate-x-[6.5%] -translate-y-1/2 rounded-[50%] bg-app-fg" />
        </div>
        <div className="flex h-full flex-col justify-between gap-8 overflow-y-auto pt-28 pb-10 pl-14">
          <ul className="flex flex-col items-start gap-10 font-heading text-3xl font-bold">
            {nav.map((n, i) => (
              <li key={n.href}>
                <TransitionLink
                  href={n.href}
                  label={n.label}
                  onClick={() => setOpen(false)}
                  className="group inline-flex items-start gap-2"
                >
                  <RollText>{n.label}</RollText>
                  <span
                    aria-hidden="true"
                    className="font-mono text-[14px] text-app-primary"
                  >
                    0{i + 1}
                  </span>
                </TransitionLink>
              </li>
            ))}
          </ul>
          <ul className="flex flex-wrap gap-3 pr-5">
            {profile.links.map((l) =>
              l.disabled ? (
                <li
                  key={l.label}
                  className="group cursor-not-allowed rounded-4xl border border-app-bg/40 px-4 py-1 font-bold opacity-50"
                >
                  <span
                    role="link"
                    aria-disabled="true"
                    title={ui.header.comingSoon}
                  >
                    <RollText hover={ui.header.comingSoon}>{l.label}</RollText>
                  </span>
                </li>
              ) : (
                <li
                  key={l.label}
                  className="rounded-4xl border border-app-bg px-4 py-1 font-bold transition-transform duration-300 hover:-translate-y-1"
                >
                  <a
                    href={l.href}
                    target={l.href.startsWith("/") ? undefined : "_blank"}
                    rel={
                      l.href.startsWith("/") ? undefined : "noopener noreferrer"
                    }
                  >
                    {l.label}
                  </a>
                </li>
              ),
            )}
          </ul>
        </div>
      </aside>
    </div>
  );
}
