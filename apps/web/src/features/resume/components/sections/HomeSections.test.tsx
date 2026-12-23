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
    render(
      <Placeholder label="Project" cover={["Title", "Caption"]} tone={tone} />,
    );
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

it.each([
  ["이력서", "resume"],
  ["포트폴리오", "portfolio"],
])("downloads the %s PDF with its Korean filename", (label, file) => {
  render(<Profile />);
  const link = screen.getByRole("link", { name: `${label} PDF 다운로드` });
  expect(link).toHaveAttribute("href", `/resume/${file}.pdf`);
  expect(link).toHaveAttribute("download", `서진규_${label}.pdf`);
});

it("switches skill categories without losing the icon-name preference", () => {
  render(<Profile />);
  expect(
    screen.getByRole("img", { name: ui.profile.photoAria }),
  ).toHaveAttribute("src", profile.photo);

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

it("links each project to its responsive cover", () => {
  render(<Projects />);
  const covers = ["01-otp", "02-seojing", "03-clab-members", "04-jing-stack"];
  const cards = screen.getAllByRole("article");
  expect(cards).toHaveLength(covers.length);
  cards.forEach((card, index) => {
    const image = card.querySelector("a img");
    const file = `${covers[index]}.webp`;
    expect(image).toHaveAttribute("src", `/resume/projects/${file}`);
    expect(image).toHaveAttribute(
      "srcset",
      `/resume/projects/800/${file} 800w, /resume/projects/${file} 1600w`,
    );
    expect(image).toHaveAccessibleName();
  });
});

it("shows a project cover without a draft label until artwork is supplied", () => {
  const project = projects[0]!;
  const previous = project.image;
  try {
    delete project.image;
    const { rerender } = render(<Projects />);
    expect(screen.queryAllByText(/image slot/i)).toHaveLength(0);
    expect(screen.getByText(project.cover[0])).toBeVisible();
    project.image = { src: "/resume/otp.webp", alt: "발표 자료와 평가표" };
    rerender(<Projects />);
    expect(screen.getByAltText(project.image.alt)).toHaveAttribute(
      "src",
      project.image.src,
    );
  } finally {
    project.image = previous;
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
