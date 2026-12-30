"use client";

import { Button, ButtonLink, SectionLabel } from "@app/design-system";

export default function BlogError() {
  return (
    <section className="journal-notice">
      <SectionLabel label="SEO Jing · Blog" />
      <h1>지금은 글을 불러올 수 없어요</h1>
      <p>연결 상태를 확인하고 잠시 후 다시 시도해 주세요.</p>
      <div>
        <Button variant="primary" onClick={() => window.location.reload()}>
          다시 시도
        </Button>
        <ButtonLink href="/blog">글 목록으로</ButtonLink>
      </div>
    </section>
  );
}
