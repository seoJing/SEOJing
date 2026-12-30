import { Button, Input } from "@app/design-system";
import type { Metadata } from "vinext/shims/metadata";

import { OpsArticleEditor } from "@/widgets/ops-articles/OpsArticleEditor";
import { OpsArticleStepper } from "@/widgets/ops-articles/OpsArticleStepper";

export const metadata: Metadata = {
  title: "SEOJing 글 편집",
  robots: { index: false, follow: false },
};

export default async function OpsArticleEditPage({
  searchParams,
}: {
  searchParams?: Promise<{ slug?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const selectedSlug = params.slug?.trim() ?? "";
  return (
    <div className="min-w-0 py-6 ops-page sm:py-10">
      <header className="mb-6">
        <a
          href="/ops/articles"
          className="text-sm ops-muted underline underline-offset-4"
        >
          ← 글 목록
        </a>
        <h1 className="mt-3 text-3xl font-bold">
          {selectedSlug ? "글 편집" : "새 글 작성"}
        </h1>
        {selectedSlug ? (
          <form
            action="/ops/articles/edit"
            className="mt-4 flex flex-wrap items-end gap-2"
          >
            <div className="min-w-0 flex-1">
              <Input name="slug" label="글 주소" defaultValue={selectedSlug} />
            </div>
            <Button variant="outline" type="submit">
              열기
            </Button>
          </form>
        ) : null}
      </header>
      <OpsArticleEditor selectedSlug={selectedSlug} />
      {selectedSlug ? <OpsArticleStepper slug={selectedSlug} /> : null}
    </div>
  );
}
