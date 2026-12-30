import { ButtonLink, SectionLabel } from "@app/design-system";

export default function MissingArticle() {
  return (
    <section className="journal-notice">
      <SectionLabel number="404" label="SEO Jing · Blog" />
      <h1>이 주소에서 글을 찾을 수 없어요</h1>
      <p>
        주소가 바뀌었거나 비공개로 전환된 글일 수 있어요. 글 목록에서 제목이나
        태그로 다시 찾아보세요.
      </p>
      <div>
        <ButtonLink variant="primary" href="/blog">
          글 목록으로
        </ButtonLink>
        <ButtonLink href="/blog?view=folders">폴더로 찾기</ButtonLink>
      </div>
    </section>
  );
}
