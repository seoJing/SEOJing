"use client";

import { lazy, Suspense, useState } from "react";
import { Button } from "@app/design-system";
import { usePublicIndex } from "@/features/blog/usePublicIndex";

const Explorer = lazy(async () => ({
  default: (await import("./PostExplorer")).PostExplorer,
}));
const loading = <p role="status">글 목록을 불러오는 중…</p>;

function Folders() {
  const { state, retry } = usePublicIndex();
  if (state.status === "error")
    return (
      <p role="alert">
        글 목록을 불러오지 못했어요.{" "}
        <Button variant="secondary" onClick={retry}>
          다시 시도
        </Button>
      </p>
    );
  if (state.status === "loading") return loading;
  return (
    <Suspense fallback={loading}>
      <Explorer contentTree={state.tree} />
    </Suspense>
  );
}

export function BlogFolders() {
  const [opened, setOpened] = useState(false);
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open) setOpened(true);
      }}
    >
      <summary className="cursor-pointer w-fit text-app-fg/80 py-3">
        폴더로 글 찾기
      </summary>
      {opened && <Folders />}
    </details>
  );
}
