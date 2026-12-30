import { ButtonLink } from "@app/design-system";
import type { Metadata } from "vinext/shims/metadata";

import { OpsArticleList } from "@/widgets/ops-articles/OpsArticleList";

export const metadata: Metadata = {
  title: "SEOJing 글 목록",
  robots: { index: false, follow: false },
};

export default function OpsArticlesPage() {
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 ops-page sm:px-4 sm:py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm ops-muted">SEOJing · 글 운영</p>
          <h1 className="mt-1 text-3xl font-bold">글 목록</h1>
        </div>
        <ButtonLink variant="primary" href="/ops/articles/edit">
          새 글 작성
        </ButtonLink>
      </header>
      <OpsArticleList />
    </div>
  );
}
