import { useSyncExternalStore } from "react";

export interface ReadRecord {
  href: string;
  title: string;
  readAt: number;
  progress?: number;
  anchor?: string;
}

const historyKey = "seojing-read-posts";
const savedKey = "seojing-saved-posts";
const change = "seojing:reading-list";
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(change, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(change, listener);
  };
}

// Keep an immutable snapshot until the actual storage string changes.
function listStore<T>(key: string, valid: (item: unknown) => item is T) {
  const empty: T[] = [];
  let last: string | null = null;
  let snapshot = empty;
  function read() {
    if (typeof window === "undefined") return empty;
    try {
      const raw = localStorage.getItem(key);
      if (raw !== last) {
        const data: unknown = raw ? JSON.parse(raw) : [];
        last = raw;
        snapshot = Array.isArray(data) ? data.filter(valid) : empty;
      }
      return snapshot;
    } catch {
      return empty;
    }
  }
  function write(items: T[]) {
    try {
      localStorage.setItem(key, JSON.stringify(items));
      window.dispatchEvent(new Event(change));
      return true;
    } catch {
      return false;
    }
  }
  function useList() {
    return useSyncExternalStore(subscribe, read, () => empty);
  }
  return { read, write, useList };
}

const validHref = (href: unknown): href is string =>
  typeof href === "string" && href.startsWith("/blog/");
const history = listStore<ReadRecord>(
  historyKey,
  (item): item is ReadRecord => {
    const row = item as Partial<ReadRecord> | null;
    return (
      !!row &&
      validHref(row.href) &&
      typeof row.title === "string" &&
      typeof row.readAt === "number" &&
      (row.progress === undefined ||
        (typeof row.progress === "number" &&
          row.progress >= 0 &&
          row.progress <= 100)) &&
      (row.anchor === undefined || typeof row.anchor === "string")
    );
  },
);
const saved = listStore<string>(savedKey, validHref);

export const getReadPosts = history.read;
export const useReadPosts = history.useList;
export const useSavedPosts = saved.useList;

export function toggleSaved(href: string) {
  const list = saved.read();
  return saved.write(
    list.includes(href) ? list.filter((x) => x !== href) : [href, ...list],
  );
}

export function markAsRead(href: string, title: string) {
  const existing = history.read();
  const prev = existing.find((post) => post.href === href);
  history.write(
    [
      {
        ...prev,
        href,
        title,
        readAt: Date.now(),
        progress: prev?.progress ?? 0,
      },
      ...existing.filter((post) => post.href !== href),
    ].slice(0, 20),
  );
}

export function updateReadProgress(
  href: string,
  progress: number,
  anchor?: string,
) {
  const existing = history.read();
  const current = existing.find((post) => post.href === href);
  if (!current || !Number.isFinite(progress)) return;
  const next = Math.min(100, Math.round(progress));
  if (next <= (current.progress ?? 0)) return;
  history.write(
    existing.map((post) =>
      post === current ? { ...post, progress: next, anchor } : post,
    ),
  );
}

export function continueHref(post: ReadRecord) {
  if (!post.progress || post.progress === 100) return post.href;
  return (
    post.href +
    (post.anchor
      ? "#" + encodeURIComponent(post.anchor)
      : "?resume=" + post.progress)
  );
}

export function clearReadPosts() {
  return history.write([]);
}
