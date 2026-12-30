import { fireEvent, render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { IconButton } from "./icon-button";
import {
  ICON_BUTTON_SIZES,
  ICON_BUTTON_VARIANTS,
} from "./icon-button.constants";

describe("IconButton", () => {
  it("names an icon without exposing duplicate content or submitting the form", () => {
    render(<IconButton aria-label="검색">검색 아이콘</IconButton>);
    const button = screen.getByRole("button", { name: "검색" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveClass(
      "sj-icon-action",
      ICON_BUTTON_SIZES.md,
      ICON_BUTTON_VARIANTS.solid,
    );
    expect(screen.getByText("검색 아이콘")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });
  it.each(["sm", "md", "lg"] as const)(
    "applies %s from the design system",
    (size) => {
      render(
        <IconButton aria-label="검색" size={size} variant="outline">
          +
        </IconButton>,
      );
      expect(screen.getByRole("button")).toHaveClass(
        ICON_BUTTON_SIZES[size],
        ICON_BUTTON_VARIANTS.outline,
      );
    },
  );
  it("preserves press state and native disabled behavior", () => {
    const click = vi.fn();
    const { rerender } = render(
      <IconButton
        variant="ghost"
        aria-label="저장"
        onClick={click}
        aria-pressed
      >
        +
      </IconButton>,
    );
    const button = screen.getByRole("button", { pressed: true });
    expect(button).toHaveClass(ICON_BUTTON_VARIANTS.ghost);
    fireEvent.click(button);
    rerender(
      <IconButton aria-label="저장" onClick={click} disabled>
        +
      </IconButton>,
    );
    fireEvent.click(button);
    expect(click).toHaveBeenCalledOnce();
  });
});
