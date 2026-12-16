import { ui } from "@/features/resume/content/site";
import { getContentTree } from "@/shared/config";
import { BlogCategoryLinks } from "../BlogCategoryLinks";
import { PostExplorer } from "@/widgets/post-explorer/PostExplorer";
import { Reveal, SplitReveal } from "@app/design-system/motion";
import { SectionLabel } from "./SectionLabel";

export async function Cases() {
  const contentTree = await getContentTree().catch((error: unknown) => {
    console.error("Resume blog index read failed", error);
    return null;
  });
  return (
    <Reveal
      id="cases"
      className="relative mt-20 flex w-full flex-col gap-8 border-t border-app-fg pt-4 pb-10 break-keep xl:pt-8 xl:pb-20"
    >
      <SectionLabel {...ui.cases.label} />
      <SplitReveal
        contentKey={ui.cases.title}
        className="font-heading text-[40px] leading-none font-extrabold sm:text-[60px] md:text-[80px] xl:text-9xl"
      >
        {ui.cases.title}
        <span className="text-app-accent">.</span>
      </SplitReveal>
      <p className="text-lg leading-relaxed">{ui.cases.lead}</p>
      {contentTree?.length ? (
        <>
          <BlogCategoryLinks contentTree={contentTree} />
          <PostExplorer contentTree={contentTree} />
        </>
      ) : (
        <p className="text-app-fg/70">
          {contentTree ? "표시할 글이 없어요." : "글 목록을 불러오지 못했어요."}
        </p>
      )}
      <a
        href="/blog"
        className="w-fit font-semibold underline underline-offset-4"
      >
        블로그 전체 글 보기 ↗
      </a>
    </Reveal>
  );
}
