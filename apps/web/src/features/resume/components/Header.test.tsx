import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { ThemeProvider } from "@app/ui";
import { afterEach, expect, it, vi } from "vitest";
import { ui } from "@/features/resume/content/site";
import { Header } from "./Header";

vi.mock("@app/design-system/motion/gsap", () => ({}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn() }),
}));

function renderHeader() {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  const view = render(<Header />, { wrapper: ThemeProvider });
  return {
    ...view,
    toggle: screen.getByRole("button", {
      name: new RegExp(`^${ui.header.menuOpen}`),
    }),
    panel: view.container.querySelector<HTMLElement>("#side-nav")!,
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.documentElement.classList.remove("menu-open");
});

it("returns focus to the mobile menu button on Escape", () => {
  const { toggle, panel } = renderHeader();
  expect(panel).toHaveAttribute("inert");
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(panel).not.toHaveAttribute("inert");
  within(panel)
    .getByRole("link", { name: /프로필/ })
    .focus();
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  expect(toggle).toHaveFocus();
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(panel).toHaveAttribute("inert");
});

it("does not leave document menu state behind after unmount", () => {
  const { toggle, unmount } = renderHeader();
  fireEvent.click(toggle);
  unmount();
  expect(document.documentElement).not.toHaveClass("menu-open");
});

it("uses the blog's own route without opening another tab", () => {
  const { toggle, panel } = renderHeader();
  fireEvent.click(toggle);
  const blog = within(panel).getByRole("link", { name: "Blog" });
  expect(blog).toHaveAttribute("href", "/blog");
  expect(blog).not.toHaveAttribute("target");
});

it("closes the mobile menu and scrolls to the selected home section", () => {
  const { toggle, panel } = renderHeader();
  const target = document.createElement("section");
  target.id = "profile-contents";
  const scrollIntoView = vi.fn();
  target.scrollIntoView = scrollIntoView;
  document.body.appendChild(target);
  const previousUrl = window.location.href;
  try {
    fireEvent.click(toggle);
    fireEvent.click(within(panel).getByRole("link", { name: "프로필" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(window.location.hash).toBe("#profile-contents");
    expect(scrollIntoView).toHaveBeenCalledOnce();
  } finally {
    window.history.replaceState(null, "", previousUrl);
    target.remove();
  }
});
