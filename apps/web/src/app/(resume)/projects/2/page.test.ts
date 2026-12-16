// @vitest-environment node
import { expect, it, vi } from "vitest";
import { projects } from "@/features/resume/content/site";
import LegacyBlogProjectPage from "./page";

const redirect = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ permanentRedirect: redirect }));

it("keeps the legacy project redirect pointed at the blog section of a real project", () => {
  LegacyBlogProjectPage();
  expect(redirect).toHaveBeenCalledExactlyOnceWith("/projects/4#blog");
  const destination = new URL(
    redirect.mock.calls[0]![0],
    "https://seojing.com",
  );
  const project = projects.find(
    ({ id }) => destination.pathname === `/projects/${id}`,
  );
  expect(project?.parts?.some(({ id }) => `#${id}` === destination.hash)).toBe(
    true,
  );
});
