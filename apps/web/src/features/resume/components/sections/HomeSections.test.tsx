import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterAll, afterEach, expect, it, vi } from "vitest";
import {
  profile,
  projects,
  skillTabs,
  ui,
} from "@/features/resume/content/site";
import { Profile } from "./Profile";
import { Projects } from "./Projects";
import { Placeholder } from "../Placeholder";

vi.hoisted(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
});
afterAll(() => {
  vi.unstubAllGlobals();
});

it.each([-1, 1.5, Number.NaN, Infinity])(
  "uses the default placeholder color for an unsupported tone (%s)",
  (tone) => {
    render(<Placeholder label="Project" tone={tone} />);
    expect(screen.getByRole("img")).toHaveClass("bg-note-1");
    expect(screen.getByRole("img")).not.toHaveClass("undefined");
  },
);

it("renders repeated and blank profile lines without duplicate React keys", () => {
  const { tagline, intro } = profile;
  const log = vi.spyOn(console, "error");
  profile.tagline = ["Repeated tagline", "Repeated tagline"];
  profile.intro = "Repeated intro\n\nRepeated intro\n\n";
  try {
    render(<Profile />);
    expect(screen.getAllByText("Repeated tagline")).toHaveLength(2);
    expect(screen.getAllByText("Repeated intro")).toHaveLength(2);
    expect(log.mock.calls.flat().join(" ")).not.toMatch(/same key/);
  } finally {
    profile.tagline = tagline;
    profile.intro = intro;
    log.mockRestore();
  }
});

it("switches skill categories without losing the icon-name preference", () => {
  render(<Profile />);
  expect(
    screen.getByRole("img", { name: ui.profile.photoAria }),
  ).toHaveAttribute("src", profile.photo);
  expect(
    screen.getByRole("button", { name: ui.profile.download }),
  ).toBeDisabled();
  const first = screen.getByRole("tab", { name: skillTabs[0]!.label });
  expect(first).toHaveAttribute("aria-selected", "true");
  const names = screen.getByRole("switch", { name: ui.profile.showNames });
  fireEvent.click(names);
  const quality = skillTabs[1]!;
  const next = screen.getByRole("tab", { name: quality.label });
  fireEvent.click(next);
  expect(next).toHaveAttribute("aria-selected", "true");
  expect(first).toHaveAttribute("aria-selected", "false");
  expect(names).toHaveAttribute("aria-checked", "true");
  expect(
    within(screen.getByRole("tabpanel")).getByText(quality.highlights[0]![0]!),
  ).toBeInTheDocument();
});

it("still renders the profile when no skill categories are configured", () => {
  const tabs = skillTabs.splice(0);
  try {
    render(<Profile />);
    expect(
      screen.getByRole("heading", { name: ui.profile.srTitle }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  } finally {
    skillTabs.push(...tabs);
  }
});

it("keeps project detail links across all three display modes", () => {
  render(<Projects />);
  const project = projects[0]!;
  const assertProjectUrl = () => {
    const title = screen.getByRole("heading", { name: `${project.title}.` });
    expect(within(title).getByRole("link")).toHaveAttribute(
      "href",
      `/projects/${project.id}`,
    );
  };
  assertProjectUrl();
  expect(screen.getByText(project.homeDescription)).toBeInTheDocument();
  for (const { id, label } of ui.projects.views.slice(1)) {
    const view = screen.getByRole("button", { name: label });
    fireEvent.click(view);
    expect(view).toHaveAttribute("aria-pressed", "true");
    assertProjectUrl();
    if (id === "list")
      expect(
        screen.queryByText(project.homeDescription),
      ).not.toBeInTheDocument();
  }
});
