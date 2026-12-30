"use client";

import { useEffect, useState } from "react";
import type { ContentTree } from "@app/utils";

type IndexState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; tree: ContentTree };

/** Call from a mounted search dialog or expanded explorer. Keep the index out of the initial page. */
export function usePublicIndex(enabled = true) {
  const [state, setState] = useState<IndexState>({ status: "loading" });
  useEffect(() => {
    if (!enabled || state.status !== "loading") return;
    const controller = new AbortController();
    fetch("/api/public/articles/index", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unavailable");
        const data = (await response.json()) as { articles?: unknown };
        if (!Array.isArray(data.articles)) throw new Error("Invalid index");
        if (!controller.signal.aborted)
          setState({ status: "ready", tree: data.articles });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "error" });
      });
    return () => controller.abort();
  }, [enabled, state.status]);
  return { state, retry: () => setState({ status: "loading" }) };
}
