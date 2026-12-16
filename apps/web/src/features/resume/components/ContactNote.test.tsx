import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ContactNote } from "./ContactNote";
import { StickyNote } from "./StickyNote";

vi.mock("@app/design-system/motion/gsap", () => ({
  prefersReducedMotion: () => false,
}));

const email = "contact@example.test";

function renderNote() {
  render(<ContactNote email={email} />);
  return screen.getByRole("button", { name: "뜯어내보세요!" });
}

describe("ContactNote", () => {
  it("keeps the email link covered until the note is activated", () => {
    const note = renderNote();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    fireEvent.click(note, { detail: 0 });
    const link = screen.getByRole("link", { name: email });
    expect(link).toHaveAttribute("href", `mailto:${email}`);
    expect(link).toHaveFocus();
    expect(
      screen.queryByRole("button", { name: "뜯어내보세요!" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /다시 붙이기/ }));
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "뜯어내보세요!" })).toBeEnabled();
  });

  it("uses the shared sticky-note surface for the cover", () => {
    expect(renderNote().closest(".sn[data-peelable]")).not.toBeNull();
  });

  it("does not expose the email when a mouse clicks the unpeeled cover", () => {
    renderNote();
    fireEvent.click(screen.getByText("Contact"), { detail: 1 });
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("reveals the email when a mouse clicks the explicit reveal button", () => {
    fireEvent.click(renderNote(), { detail: 1 });
    expect(screen.getByRole("link", { name: email })).toHaveFocus();
  });

  it("keeps the shared note's default restick action without reveal content", () => {
    render(<StickyNote>Project note</StickyNote>);
    expect(screen.getByText("Project note").tagName).toBe("DIV");
    expect(screen.getByRole("button")).toHaveAttribute("data-sn-restick");
  });
});
