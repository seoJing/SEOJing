// @vitest-environment node
import { expect, it, vi } from "vitest";
import ProjectPage, { generateMetadata } from "./page";

const notFoundSignal = vi.hoisted(() => new Error("notFound"));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw notFoundSignal;
  },
}));
vi.mock("@app/design-system/motion/gsap", () => ({}));

it("rejects an unknown project at the page boundary before returning content", async () => {
  const props = {
    params: Promise.resolve({ id: "no-such-project" }),
    searchParams: Promise.resolve({}),
  };
  await expect(ProjectPage(props)).rejects.toBe(notFoundSignal);
  await expect(generateMetadata(props)).resolves.toMatchObject({
    robots: { index: false },
  });
});

it("returns a canonical URL and content for a known project", async () => {
  const props = {
    params: Promise.resolve({ id: "devflow" }),
    searchParams: Promise.resolve({}),
  };
  await expect(ProjectPage(props)).resolves.toMatchObject({ type: "article" });
  await expect(generateMetadata(props)).resolves.toMatchObject({
    alternates: { canonical: "https://seojing.com/projects/devflow" },
    openGraph: { type: "article" },
  });
});
