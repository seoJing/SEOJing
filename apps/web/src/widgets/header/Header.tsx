"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { IconAction, Wordmark } from "@app/design-system";
import {
  IoSearchOutline,
  IoBookmarkOutline,
  IoMenuOutline,
  IoCloseOutline,
} from "react-icons/io5";
import { ThemeToggle } from "@/features/resume/components/ThemeToggle";
import { BlogSearch } from "@/widgets/blog-search/BlogSearch";
import { siteLinks } from "./header.constants";

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        document.querySelector("dialog[open], [role=dialog]")
      )
        return;
      if (event.key === "Escape" && open) {
        setOpen(false);
        menuButton.current?.focus();
      }
      if (
        event.key !== "/" ||
        (event.target instanceof Element &&
          event.target.closest("input,textarea,select,[contenteditable]"))
      )
        return;
      event.preventDefault();
      setOpen(false);
      setSearch(true);
    }
    function dismiss(event: Event) {
      if (
        event.target instanceof Node &&
        !header.current?.contains(event.target)
      )
        setOpen(false);
    }
    document.addEventListener("keydown", keydown);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);
  return (
    <header className="journal-header" ref={header}>
      <div className="journal-header__inner">
        <a href="/blog" aria-label="SEO Jing 블로그 홈">
          <Wordmark logo="/resume/logo.png" name="SEO Jing" />
        </a>
        <div className="journal-header__tools">
          <IconAction
            ref={searchButton}
            label="블로그 검색"
            aria-keyshortcuts="/"
            onClick={() => {
              setOpen(false);
              setSearch(true);
            }}
          >
            <IoSearchOutline />
          </IconAction>
          <a href="/blog?view=saved" aria-label="읽기 목록" title="읽기 목록">
            <IoBookmarkOutline aria-hidden />
          </a>
          <ThemeToggle />
          <IconAction
            ref={menuButton}
            label={open ? "메뉴 닫기" : "메뉴 열기"}
            aria-controls="site-links"
            aria-expanded={open}
            className="journal-header__menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <IoCloseOutline /> : <IoMenuOutline />}
          </IconAction>
        </div>
        <nav id="site-links" data-open={open} aria-label="사이트">
          {siteLinks.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              aria-current={
                pathname === href || pathname.startsWith(href + "/")
                  ? "page"
                  : undefined
              }
            >
              {label}
            </a>
          ))}
        </nav>
      </div>
      {search && (
        <BlogSearch
          onClose={() => {
            setSearch(false);
            searchButton.current?.focus();
          }}
        />
      )}
    </header>
  );
}
