import { describe, expect, it } from "vitest";
import { hasStackIcon } from "../components/StackIcon";
import { cases, fmt, profile, projects, skillTabs } from "./site";

describe("portfolio navigation and stack", () => {
  it("lists SEOJing once with both parts and preserves their detailed stacks", () => {
    expect(projects.map(({ id }) => id)).toEqual(["1", "4", "3", "devflow"]);
    const project = projects.find(({ title }) => title === "SEOJing");
    expect(project?.parts?.map(({ id, demo }) => ({ id, demo }))).toEqual([
      { id: "resume", demo: "/" },
      { id: "blog", demo: "/blog" },
    ]);
    expect(project?.stack).toEqual(
      expect.arrayContaining([
        "React",
        "TypeScript",
        "vinext",
        "GSAP",
        "Lenis",
        "WebGL",
        "Tailwind CSS",
        "Cloudflare Workers",
        "Fastify",
        "PostgreSQL",
      ]),
    );
    expect(
      cases.filter(({ href }) => href === "/projects/4#blog"),
    ).toHaveLength(3);
    expect(profile.links.map((link) => link.href)).toEqual([
      "https://github.com/seoJing",
      "/blog",
      "/design-system",
    ]);
  });

  it("marks only off-site case links as external", () => {
    const origin = "https://seojing.com";
    for (const item of cases) {
      expect(Boolean(item.external), item.id).toBe(
        new URL(item.href, origin).origin !== origin,
      );
    }
  });

  it("keeps only selected implementation tools in the profile stack", () => {
    expect(skillTabs.find(({ id }) => id === "frontend")?.items).toEqual(
      expect.arrayContaining(["TanStack Query", "Vanilla Extract"]),
    );
    expect(skillTabs.find(({ id }) => id === "quality")?.items).toContain(
      "MSW",
    );
    expect(skillTabs.find(({ id }) => id === "workflow")?.items).toEqual(
      expect.arrayContaining(["OpenClaw", "Jev"]),
    );
    const profileStack = skillTabs.flatMap(({ items }) => items);
    for (const library of [
      "GSAP",
      "Lenis",
      "Jotai",
      "Zustand",

      "PDF.js",
      "Tiptap",

      "Zod",
    ]) {
      expect(profileStack).not.toContain(library);
    }
    expect(profileStack).toEqual(
      expect.arrayContaining(["React", "TypeScript", "Next.js", "PostgreSQL"]),
    );
    expect(projects.some(({ stack }) => stack.includes("Jotai"))).toBe(true);
  });

  it("has an explicit icon for every profile and project stack label", () => {
    const names = new Set([
      ...skillTabs.flatMap((tab) => tab.items),
      ...projects.flatMap((project) => project.stack),
    ]);
    expect([...names].filter((name) => !hasStackIcon(name))).toEqual([]);
    expect(hasStackIcon("constructor")).toBe(false);
    expect(hasStackIcon("__proto__")).toBe(false);
  });

  it("only substitutes provided template variables, including zero and empty strings", () => {
    expect(
      fmt("{count}|{label}|{missing}|{constructor}", { count: 0, label: "" }),
    ).toBe("0||{missing}|{constructor}");
  });
});
