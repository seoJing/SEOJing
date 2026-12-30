import { LinkStrip } from "@app/design-system";
import { getItemsForPath, type ContentTree } from "@app/utils";
import {
  IoFolderOpenOutline,
  IoListOutline,
  IoArrowBack,
  IoArrowForward,
} from "react-icons/io5";
import { PostExplorer } from "@/widgets/post-explorer/PostExplorer";
import {
  archiveHref,
  archivePage,
  archiveQuery,
  postsFromTree,
  topicName,
  type SearchParams,
} from "./archive";
import { PostStory } from "./PostStory";
import { Library } from "./Library";

interface ArchiveProps {
  tree: ContentTree;
  params?: SearchParams;
  root?: string[];
}

export function Archive({ tree, params = {}, root = [] }: ArchiveProps) {
  const folder = root.length > 0;
  const path = folder ? "/" + root.join("/") : "/";
  const base = folder ? "/blog" + path : "/blog";
  const nodes = getItemsForPath(tree, path);
  const posts = postsFromTree(nodes);
  const query = archiveQuery(params);
  const { view, topic, q, tag } = query;
  if (!folder && (view === "saved" || view === "recent"))
    return <Library posts={posts} recent={view === "recent"} />;
  const folders = view === "folders";
  const { page, pages, total, visible } = archivePage(posts, query);
  const home = !folder && !folders && !topic && !q && !tag && page === 1;
  const feature = home ? visible[0] : undefined;
  const cards = home ? visible.slice(1, 4) : [];
  const rows = home ? visible.slice(4) : visible;
  const topics = [...new Set(posts.map((post) => post.topic))];
  const children = nodes.filter((node) => node.type === "folder");
  const title = folder ? root.map(topicName).join(" / ") : "블로그";
  const resultLabel = q ? "‘" + q + "’ 검색 결과" : tag ? "#" + tag : undefined;
  const href = (page: number) =>
    archiveHref(base, { ...query, page: page > 1 ? String(page) : undefined });
  return (
    <>
      {folder && (
        <a
          className="journal-back"
          href={
            root.length === 1 ? "/blog" : "/blog/" + root.slice(0, -1).join("/")
          }
        >
          <IoArrowBack aria-hidden />{" "}
          {root.length === 1 ? "전체 글" : topicName(root.at(-2)!)}
        </a>
      )}
      <h1 className={home ? "sr-only" : "journal-title"}>
        {folders
          ? "폴더로 보기"
          : (resultLabel ?? (topic ? topic + " 글" : title))}
      </h1>
      {feature && (
        <PostStory post={feature} variant="feature" canSave={false} />
      )}
      {folder && children.length > 0 && (
        <nav aria-label="하위 분류" className="journal-subfolders">
          {children.map((node) => (
            <a href={"/blog" + node.path} key={node.path}>
              <IoFolderOpenOutline aria-hidden />
              {topicName(node.name)}
            </a>
          ))}
        </nav>
      )}
      <div className="journal-filters" id="posts">
        <LinkStrip className="journal-tabs" label="분야별 글 목록">
          <a
            href={base}
            aria-current={!topic && !tag && !q && !folders ? "page" : undefined}
          >
            전체 글 <span>{posts.length}</span>
          </a>
          {!folder &&
            topics.map((name) => (
              <a
                key={name}
                href={archiveHref(base, { topic: name })}
                aria-current={name === topic ? "page" : undefined}
              >
                {name}
              </a>
            ))}
        </LinkStrip>
        <a
          className="journal-view"
          href={folders ? base : archiveHref(base, { view: "folders" })}
        >
          {folders ? (
            <IoListOutline aria-hidden />
          ) : (
            <IoFolderOpenOutline aria-hidden />
          )}
          <span>{folders ? "목록으로 보기" : "폴더로 보기"}</span>
        </a>
      </div>
      {folders ? (
        <PostExplorer rootPath={path} contentTree={tree} />
      ) : (
        <>
          {resultLabel && <p className="journal-result-count">총 {total}편</p>}
          {cards.length > 0 && (
            <div className="journal-cards">
              {cards.map((post) => (
                <PostStory key={post.href} post={post} variant="card" />
              ))}
            </div>
          )}
          {rows.length > 0 && (
            <div className="journal-rows">
              {rows.map((post) => (
                <PostStory post={post} key={post.href} />
              ))}
            </div>
          )}
          {total === 0 && (
            <div className="journal-empty">
              <h2>
                {posts.length
                  ? "조건에 맞는 글이 없어요."
                  : "아직 공개한 글이 없어요."}
              </h2>
              <a href="/blog">전체 글 보기 →</a>
            </div>
          )}
          {pages > 1 && (
            <nav className="journal-pages" aria-label="페이지 이동">
              {page > 1 && (
                <a href={href(page - 1)} rel="prev" aria-label="이전 페이지">
                  <IoArrowBack />
                </a>
              )}
              {Array.from(
                { length: Math.min(5, pages) },
                (_, i) => Math.max(1, Math.min(page - 2, pages - 4)) + i,
              ).map((n) => (
                <a
                  key={n}
                  href={href(n)}
                  aria-current={n === page ? "page" : undefined}
                >
                  {n}
                  <span className="sr-only">페이지</span>
                </a>
              ))}
              {page < pages && (
                <a href={href(page + 1)} rel="next" aria-label="다음 페이지">
                  <IoArrowForward />
                </a>
              )}
            </nav>
          )}
        </>
      )}
    </>
  );
}
