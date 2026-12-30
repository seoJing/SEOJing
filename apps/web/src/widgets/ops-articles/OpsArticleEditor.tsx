"use client";

import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { Badge, Button, Card, Input, Textarea } from "@app/design-system";
import { DocumentMetadata } from "./DocumentMetadata";
import {
  readDocumentFields,
  writeDocumentFields,
  documentErrors,
  validDraftSlug,
} from "./document-fields";

import { documentNodes, isArticleSlug } from "@/shared/content/native-document";
import { downloadText } from "@/shared/lib/download-text";
import { ArticlePreview } from "@/shared/content/ArticlePreview";
import type { BackendArticleApiResponse } from "@/shared/content/article-adapter";

import {
  normalizeBlocks,
  toBackendBlocks,
  type ArticleBlock,
} from "./ops-article-editor.utils";
import { emptyArticleDocument, type ArticleDocument } from "./editor-document";

// The Worker renders the form and the same placeholder used during hydration.
// Keep Tiptap and the legacy editor out of the server dependency graph.
const subscribe = () => () => {};
const DocumentEditor = import.meta.env.SSR
  ? null
  : lazy(async () => ({
      default: (await import("./NativeDocumentEditor")).NativeDocumentEditor,
    }));
function NativeDocumentEditor(
  props: React.ComponentProps<NonNullable<typeof DocumentEditor>>,
) {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const fallback = <p role="status">본문 편집기를 여는 중…</p>;
  if (!mounted || !DocumentEditor) return fallback;
  return (
    <Suspense fallback={fallback}>
      <DocumentEditor {...props} />
    </Suspense>
  );
}

type EditorArticle = {
  slug?: string;
  title?: string;
  description?: string | null;
  category?: string;
  status?: string;
  sourceFormat?: string;
  document?: ArticleDocument | null;
  tags?: string[];
  cover?: { src: string; alt: string; caption?: string; kind?: string } | null;
  summaryVideo?: {
    src: string;
    title?: string;
    caption?: string;
    poster?: string;
    subtitles?: string;
    provider?: string;
  } | null;
  displayDate?: string | null;
  displayUpdatedAt?: string | null;
  editingRevisionId?: string | null;
  sourceText?: string;
  preview?: BackendArticleApiResponse;
  blocks?: ArticleBlock[];
  currentRevisionNumber?: number | null;
  editingRevisionNumber?: number | null;
  hasUnpublishedChanges?: boolean;
  revisions?: Array<{
    revisionNumber: number;
    sourceFormat?: string;
    changeSummary?: string | null;
    createdAt: string;
    isPublished: boolean;
  }>;
  publishedAt?: string | null;
  updatedAt?: string;
};

type EditorPayload = {
  ok?: boolean;
  article?: EditorArticle;
  error?: string;
};

type MutationPayload = {
  ok?: boolean;
  article?: EditorArticle;
  error?: string;
  status?: number;
  issues?: Array<{ name: string; line: number }>;
  backendPublished?: boolean;
  retryAction?: string;
};

const BlockEditor = import.meta.env.SSR
  ? null
  : lazy(async () => ({
      default: (await import("./BlockEditor")).BlockEditor,
    }));

export function OpsArticleEditor({ selectedSlug }: { selectedSlug: string }) {
  const [payload, setPayload] = useState<EditorPayload | null>(null);
  const [blocks, setBlocks] = useState<ArticleBlock[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("SEOJing");
  const [document, setDocument] =
    useState<ArticleDocument>(emptyArticleDocument);
  const [fields, setFields] = useState(() => readDocumentFields());
  const [status, setStatus] = useState<
    "idle" | "loading" | "saving" | "publishing"
  >("idle");
  const [message, setMessage] = useState("");
  const [snapshotRetryAction, setSnapshotRetryAction] = useState<
    "syncPublished" | "reconcileVisibility" | null
  >(null);

  const isBusy = status !== "idle";
  const article =
    payload?.article?.slug === selectedSlug ? payload.article : undefined;
  const hasSelection = selectedSlug.trim().length > 0;
  const isBlockArticle = article?.sourceFormat === "BLOCKS";
  const isDocumentArticle = article?.sourceFormat === "DOCUMENT";

  function loadDraft(body: EditorPayload) {
    setPayload(body);
    setBlocks(normalizeBlocks(body.article?.blocks));
    setTitle(body.article?.title ?? "");
    setDescription(body.article?.description ?? "");
    setCategory(body.article?.category ?? "SEOJing");
    setDocument(body.article?.document ?? emptyArticleDocument);
    setFields(readDocumentFields(body.article));
  }

  useEffect(() => {
    if (!hasSelection) return;
    const controller = new AbortController();
    fetch(`/api/ops/articles?slug=${encodeURIComponent(selectedSlug)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const body = (await response.json()) as EditorPayload;
        if (!response.ok || !body.ok) {
          throw new Error(body.error ?? `read failed: ${response.status}`);
        }
        if (!controller.signal.aborted) loadDraft(body);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const text = error instanceof Error ? error.message : "unknown error";
        setPayload({ ok: false, error: text });
        setMessage(`불러오기 실패: ${text}`);
      })
      .finally(() => {
        if (!controller.signal.aborted) setStatus("idle");
      });

    return () => controller.abort();
  }, [hasSelection, selectedSlug]);

  const invalidMedia =
    isDocumentArticle && Object.keys(documentErrors(fields)).length > 0;
  const dirty = useMemo(() => {
    return (
      Boolean(article) &&
      (title !== (article?.title ?? "") ||
        description !== (article?.description ?? "") ||
        category !== (article?.category ?? "SEOJing") ||
        (isDocumentArticle
          ? document !== (article?.document ?? emptyArticleDocument) ||
            JSON.stringify(fields) !==
              JSON.stringify(readDocumentFields(article))
          : isBlockArticle
            ? JSON.stringify(blocks) !==
              JSON.stringify(normalizeBlocks(article?.blocks))
            : false))
    );
  }, [
    article,
    blocks,
    category,
    description,
    isBlockArticle,
    isDocumentArticle,
    document,
    fields,
    title,
  ]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const draftFields = useMemo(
    () => ({
      slug: selectedSlug,
      title,
      description,
      category,
      ...(isBlockArticle
        ? { blocks: toBackendBlocks(blocks) }
        : { document, ...writeDocumentFields(fields, article) }),
      expectedRevisionId: article?.editingRevisionId,
    }),
    [
      selectedSlug,
      title,
      description,
      category,
      isBlockArticle,
      blocks,
      document,
      fields,
      article,
    ],
  );
  const [draftPreview, setDraftPreview] = useState<{
    request: typeof draftFields;
    article?: BackendArticleApiResponse;
    error?: string;
  } | null>(null);
  useEffect(() => {
    if (
      !article ||
      !dirty ||
      invalidMedia ||
      !(isDocumentArticle || isBlockArticle)
    )
      return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/ops/articles", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "preview", ...draftFields }),
          signal: controller.signal,
        });
        const body = (await response.json()) as {
          ok?: boolean;
          preview?: BackendArticleApiResponse;
          error?: string;
        };
        if (!response.ok || !body.ok || !body.preview)
          throw new Error(body.error ?? "미리보기를 불러오지 못했습니다.");
        if (!controller.signal.aborted)
          setDraftPreview({ request: draftFields, article: body.preview });
      } catch (error) {
        if (!controller.signal.aborted)
          setDraftPreview({
            request: draftFields,
            error: error instanceof Error ? error.message : "미리보기 실패",
          });
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    article,
    dirty,
    isDocumentArticle,
    isBlockArticle,
    draftFields,
    invalidMedia,
  ]);
  const currentDraftPreview =
    draftPreview?.request === draftFields ? draftPreview : null;
  const preview = dirty ? currentDraftPreview?.article : article?.preview;

  async function mutate(
    action:
      | "saveBlocks"
      | "saveDocument"
      | "restoreRevision"
      | "publish"
      | "syncPublished"
      | "reconcileVisibility"
      | "unpublish"
      | "archive"
      | "delete",
    revisionNumber?: number,
  ) {
    setStatus(action === "publish" ? "publishing" : "saving");
    setMessage("");
    try {
      const response = await fetch("/api/ops/articles", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action,
          ...(action === "saveDocument" || action === "saveBlocks"
            ? draftFields
            : { slug: selectedSlug }),
          revisionNumber,
        }),
      });
      const body = (await response.json()) as MutationPayload;
      if (!response.ok || !body.ok) {
        if (
          body.retryAction === "syncPublished" ||
          body.retryAction === "reconcileVisibility"
        ) {
          setSnapshotRetryAction(body.retryAction);
        }
        const issue = body.issues?.[0];
        throw new Error(
          issue
            ? `${body.error ?? "본문 변환 미완료"} (${issue.name}, ${issue.line}행)`
            : (body.error ?? `request failed: ${response.status}`),
        );
      }
      setSnapshotRetryAction(null);
      if (action === "delete") {
        window.location.assign("/ops/articles");
        return;
      }
      setMessage(
        action === "publish"
          ? "발행 완료. 공개 글과 목록을 다시 불러옵니다."
          : action === "syncPublished" || action === "reconcileVisibility"
            ? "공개 사본 동기화가 완료됐습니다."
            : action === "unpublish"
              ? "비공개 초안으로 전환했습니다."
              : action === "archive"
                ? "글을 보관하고 공개 목록에서 내렸습니다."
                : action === "restoreRevision"
                  ? "이전 수정본을 새 비공개 수정본으로 복원했습니다. 확인 후 발행하세요."
                  : "수정본을 저장했습니다. 발행할 때까지 현재 공개본이 유지됩니다.",
      );
      const saved = body.article;
      if (
        action === "saveDocument" &&
        saved?.slug === selectedSlug &&
        saved.sourceFormat === "DOCUMENT" &&
        saved.document &&
        saved.editingRevisionId
      ) {
        loadDraft({ ok: true, article: saved });
      } else {
        await reload();
      }
    } catch (error) {
      const text = error instanceof Error ? error.message : "unknown error";
      setMessage(`${action === "publish" ? "발행" : "저장"} 실패: ${text}`);
    } finally {
      setStatus("idle");
    }
  }

  async function reload() {
    const response = await fetch(
      `/api/ops/articles?slug=${encodeURIComponent(selectedSlug)}`,
      { cache: "no-store" },
    );
    const body = (await response.json()) as EditorPayload;
    if (!response.ok || !body.ok) {
      throw new Error(body.error ?? `reload failed: ${response.status}`);
    }
    loadDraft(body);
  }

  if (!hasSelection) {
    return <NewCmsArticleForm />;
  }
  if (!payload || (payload.article && !article))
    return <p role="status">편집할 글을 불러오는 중…</p>;

  return (
    <section className="space-y-4">
      <ArticleStatusCard
        article={article}
        message={message}
        selectedSlug={selectedSlug}
      />

      {article ? (
        <div className="ops-doc">
          <ArticleMetadata
            description={description}
            disabled={isBusy || (!isDocumentArticle && !isBlockArticle)}
            onDescriptionChange={setDescription}
            onTitleChange={setTitle}
            title={title}
          />
          <CategoryInput
            value={category}
            onChange={setCategory}
            disabled={isBusy || (!isDocumentArticle && !isBlockArticle)}
          />
          {isDocumentArticle ? (
            <>
              <DocumentMetadata
                slug={selectedSlug}
                title={title}
                description={description}
                document={document}
                fields={fields}
                onChange={setFields}
                disabled={isBusy}
              />
              <NativeDocumentEditor
                key={`${selectedSlug}:${article.editingRevisionId ?? "draft"}`}
                value={document}
                onChange={setDocument}
                disabled={isBusy}
              />
            </>
          ) : isBlockArticle && BlockEditor ? (
            <Suspense fallback={<p role="status">기존 블록을 여는 중…</p>}>
              <BlockEditor
                blocks={blocks}
                disabled={isBusy}
                onChange={setBlocks}
              />
            </Suspense>
          ) : (
            <div className="mt-6 min-w-0 space-y-4">
              <p
                role="status"
                className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
              >
                이 글은 이전 형식입니다. JSON 문서 전환을 완료한 뒤
                리치에디터에서 수정·공개할 수 있습니다.
              </p>
              <Textarea
                label="이전 원문 (읽기 전용)"
                value={article.sourceText ?? ""}
                readOnly
                disabled
                className="ops-mono"
                rows={16}
              />
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {snapshotRetryAction ? (
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                onClick={() => void mutate(snapshotRetryAction)}
              >
                공개 사본 다시 동기화
              </Button>
            ) : null}
            <Button
              variant="primary"
              onClick={() =>
                void mutate(isDocumentArticle ? "saveDocument" : "saveBlocks")
              }
              disabled={
                isBusy ||
                invalidMedia ||
                (!isDocumentArticle && !isBlockArticle) ||
                (isDocumentArticle
                  ? !document.content?.length || !title.trim()
                  : blocks.length === 0)
              }
            >
              {status === "saving" ? "저장 중" : "저장"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                if (
                  article.status === "PUBLISHED" &&
                  !article.hasUnpublishedChanges
                ) {
                  if (window.confirm("이 글을 비공개로 전환할까요?"))
                    void mutate("unpublish");
                } else if (window.confirm("저장된 최신 수정본을 공개할까요?")) {
                  void mutate("publish");
                }
              }}
              disabled={
                isBusy ||
                dirty ||
                (!isDocumentArticle &&
                  !isBlockArticle &&
                  (article.status !== "PUBLISHED" ||
                    article.hasUnpublishedChanges))
              }
            >
              {status === "publishing"
                ? "변경 중"
                : article.status === "PUBLISHED"
                  ? article.hasUnpublishedChanges
                    ? "최신 수정본 공개"
                    : "공개 → 비공개"
                  : "비공개 → 공개"}
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                window.confirm(
                  "CMS 글과 모든 수정본을 영구 삭제합니다. 계속할까요?",
                ) && void mutate("delete")
              }
              disabled={isBusy}
            >
              삭제
            </Button>
          </div>
          <p className="mt-3 text-xs leading-5 ops-muted">
            저장하면 새 비공개 수정본이 생깁니다. 공개 상태의 글도 저장된 최신
            수정본은 공개로 전환하기 전까지 반영되지 않습니다.
          </p>
          {message && (
            <p role="status" className="ops-status__note">
              {message}
            </p>
          )}
          <details className="ops-block mt-6">
            <summary className="cursor-pointer text-sm font-semibold">
              수정 기록 ({article.revisions?.length ?? 0})
            </summary>
            <ul className="mt-3 space-y-2">
              {article.revisions?.map((revision) => (
                <li
                  key={revision.revisionNumber}
                  className="flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <span>
                    #{revision.revisionNumber} ·{" "}
                    {revision.sourceFormat ?? "이전 형식"} ·{" "}
                    {revision.changeSummary ?? "수정"}
                    {revision.isPublished ? " · 현재 공개본" : ""}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={
                      isBusy ||
                      invalidMedia ||
                      (!isDocumentArticle && !isBlockArticle) ||
                      revision.sourceFormat !== article.sourceFormat ||
                      dirty ||
                      revision.revisionNumber === article.editingRevisionNumber
                    }
                    onClick={() =>
                      window.confirm(
                        `수정본 #${revision.revisionNumber}을 새 비공개 수정본으로 복원할까요?`,
                      ) &&
                      void mutate("restoreRevision", revision.revisionNumber)
                    }
                  >
                    수정본으로 복원
                  </Button>
                </li>
              ))}
            </ul>
          </details>
        </div>
      ) : (
        <p className="rounded-2xl border border-zinc-200 p-5 text-sm dark:border-zinc-800">
          이 글의 편집본을 찾지 못했습니다. 글 목록에서 발행 상태와 주소를
          확인해 주세요.
        </p>
      )}
      {article && (isDocumentArticle || isBlockArticle) ? (
        <section aria-label="공개 화면 미리보기" className="mt-8 min-w-0">
          <h2 className="mb-4 text-xl font-semibold">공개 화면 미리보기</h2>
          {preview ? (
            <ArticlePreview article={preview} />
          ) : (
            <p role={currentDraftPreview?.error ? "alert" : "status"}>
              {invalidMedia
                ? "표시된 입력 오류를 수정하면 미리보기를 갱신합니다."
                : dirty
                  ? (currentDraftPreview?.error ??
                    "공개 화면 미리보기를 준비하고 있습니다…")
                  : "안전한 공개 미리보기를 사용할 수 없습니다. 다시 불러오세요."}
            </p>
          )}
        </section>
      ) : null}
    </section>
  );
}

function NewCmsArticleForm() {
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("SEOJing");
  const [document, setDocument] =
    useState<ArticleDocument>(emptyArticleDocument);
  const [fields, setFields] = useState(() => readDocumentFields());
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function createDraft() {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/ops/articles", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "createDocument",
          slug: slug.trim(),
          title,
          description,
          category,
          document,
          ...writeDocumentFields(fields),
        }),
      });
      const body = (await response.json()) as MutationPayload;
      if (!response.ok || !body.ok || !body.article?.slug) {
        throw new Error(
          body.error ?? `draft create failed: ${response.status}`,
        );
      }
      window.location.assign(
        `/ops/articles/edit?slug=${encodeURIComponent(body.article.slug)}`,
      );
    } catch (error) {
      setMessage(
        `CMS 초안 생성 실패: ${error instanceof Error ? error.message : "unknown error"}`,
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="ops-doc">
      <p className="mt-2 max-w-2xl text-sm leading-6 ops-muted">
        새 글은 비공개 초안으로 저장됩니다. 미리보기를 확인한 뒤 발행하세요.
      </p>
      <div className="mt-5">
        <Input
          label="글 주소"
          placeholder="okayjing/cms-native-first-post"
          error={
            slug && !validDraftSlug(slug)
              ? "한글, 영문, 숫자, 밑줄을 쓰고 단어는 하이픈 하나로, 경로는 /로 구분해 주세요."
              : undefined
          }
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          disabled={saving}
        />
      </div>
      <ArticleMetadata
        description={description}
        disabled={saving}
        onDescriptionChange={setDescription}
        onTitleChange={setTitle}
        title={title}
      />
      <CategoryInput
        value={category}
        onChange={setCategory}
        disabled={saving}
      />
      <DocumentMetadata
        slug={slug}
        title={title}
        description={description}
        document={document}
        fields={fields}
        onChange={setFields}
        disabled={saving}
      />
      <NativeDocumentEditor
        value={document}
        onChange={setDocument}
        disabled={saving}
      />
      {message ? (
        <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:bg-rose-950/30 dark:text-rose-200">
          {message}
        </p>
      ) : null}
      <Button
        variant="primary"
        className="mt-5"
        onClick={() => void createDraft()}
        disabled={
          saving ||
          !validDraftSlug(slug) ||
          Object.keys(documentErrors(fields)).length > 0 ||
          !title.trim() ||
          !document.content?.length
        }
      >
        {saving ? "CMS 초안 생성 중" : "CMS 초안 만들기"}
      </Button>
    </section>
  );
}

function ArticleMetadata({
  title,
  description,
  onTitleChange,
  onDescriptionChange,
  disabled,
}: {
  title: string;
  description: string;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="ops-fields">
      <Input
        label="글 제목"
        value={title}
        disabled={disabled}
        onChange={(event) => onTitleChange(event.target.value)}
      />
      <Textarea
        label="글 소개"
        value={description}
        rows={2}
        disabled={disabled}
        onChange={(event) => onDescriptionChange(event.target.value)}
      />
    </div>
  );
}

function CategoryInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="ops-fields">
      <Input
        label="카테고리"
        value={value}
        list="cms-article-categories"
        disabled={disabled}
        placeholder="Study 또는 새 카테고리 입력"
        onChange={(e) => onChange(e.target.value)}
      />
      <datalist id="cms-article-categories">
        {["SEOJing", "Study", "okayJing", "C-Lab", "KD Team", "SPOT"].map(
          (name) => (
            <option key={name} value={name} />
          ),
        )}
      </datalist>
    </div>
  );
}

function ArticleStatusCard({
  article,
  message,
  selectedSlug,
}: {
  article?: EditorArticle;
  message: string;
  selectedSlug: string;
}) {
  return (
    <Card elevation="flat" className="ops-status">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium ops-muted">
            선택한 글 · {selectedSlug}
          </p>
          <h2 className="mt-1 break-words text-2xl font-semibold">
            {article?.title ?? selectedSlug}
          </h2>
          {article && article.status === "PUBLISHED" ? (
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <a
                href={`/blog/${selectedSlug}`}
                className="inline-block text-sm underline underline-offset-4"
              >
                공개 글 보기
              </a>
              <PublicArticleExport article={article} />
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <StatusPill
            label="형식"
            value={
              article?.sourceFormat === "DOCUMENT"
                ? "CMS 문서"
                : article?.sourceFormat === "BLOCKS"
                  ? "기존 CMS 블록"
                  : "이전 형식"
            }
          />
          <StatusPill
            label="상태"
            value={
              article?.status === "PUBLISHED"
                ? "공개"
                : article?.status === "ARCHIVED"
                  ? "보관"
                  : "비공개"
            }
          />
          {article?.hasUnpublishedChanges ? (
            <StatusPill label="수정본" value="저장됨 · 비공개" />
          ) : null}
        </div>
      </div>
      {message && !article ? (
        <p role="status" className="ops-status__note">
          {message}
        </p>
      ) : null}
    </Card>
  );
}
function StatusPill({ label, value }: { label: string; value: string }) {
  return (
    <Badge>
      {label} · {value}
    </Badge>
  );
}

// Keep exports on the same public projection the reader sees. Never include
// the local draft, raw CMS fields, revision history or a pending revision.
function PublicArticleExport({ article }: { article: EditorArticle }) {
  const {
    currentRevisionNumber,
    editingRevisionNumber,
    hasUnpublishedChanges,
    preview,
  } = article;
  if (
    article.status !== "PUBLISHED" ||
    article.sourceFormat !== "DOCUMENT" ||
    !currentRevisionNumber ||
    currentRevisionNumber !== editingRevisionNumber ||
    hasUnpublishedChanges !== false ||
    !preview?.slug ||
    preview.slug !== article.slug ||
    !preview.title?.trim() ||
    !isArticleSlug(preview.slug) ||
    !documentNodes(preview.body?.document)?.length
  )
    return null;
  const { slug, title, body } = preview;
  return (
    <Button
      variant="outline"
      size="sm"
      title="발표 자료와 낭독 원고에 쓸 현재 공개본을 저장합니다."
      onClick={() =>
        downloadText(
          JSON.stringify(
            [{ slug, title, status: "PUBLISHED", document: body.document }],
            null,
            2,
          ) + "\n",
          (slug.split("/").at(-1) || "article") + ".json",
          "application/json",
        )
      }
    >
      공개 원고 받기 (JSON)
    </Button>
  );
}
