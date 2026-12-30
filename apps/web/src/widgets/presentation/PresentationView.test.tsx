import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { PresentationView } from "./PresentationView";

function Example() {
  const article = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>열기</button>
      <article ref={article}>
        <h1>원문 제목</h1>
        <div data-presentation-content>
          <h2 id="start">개요</h2>
          <p>본문에 포함된 설명</p>
          <div data-code-block data-code-language="js">
            <pre>console.log(42)</pre>
          </div>
        </div>
      </article>
      {open && (
        <PresentationView
          title="발표"
          slug="tech/demo"
          articleRef={article}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
afterEach(() => vi.restoreAllMocks());

function cancel(dialog: HTMLElement) {
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
}

it("navigates real slides, keeps the source IDs unique and restores focus", async () => {
  render(<Example />);
  const trigger = screen.getByText("열기");
  trigger.focus();
  fireEvent.click(trigger);
  const dialog = screen.getByRole("dialog", { name: "프레젠테이션" });
  const deck = within(dialog);
  const select = deck.getByRole("combobox");
  await waitFor(() =>
    expect(deck.getAllByRole("option").length).toBeGreaterThan(2),
  );
  expect(deck.queryByText("원문 제목")).toBeNull();
  fireEvent.keyDown(dialog, { key: "ArrowRight" });
  await waitFor(() =>
    expect(deck.getByText("개요", { selector: "h2" })).toBeVisible(),
  );
  expect(document.querySelectorAll("#start")).toHaveLength(1);
  fireEvent.keyDown(select, { key: "ArrowRight" });
  expect(select).toHaveValue("1");
  fireEvent.click(deck.getByRole("button", { name: "발표 설정" }));
  fireEvent.click(deck.getByRole("button", { name: "크게" }));
  expect(deck.getByRole("button", { name: "크게" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  cancel(dialog);
  expect(deck.queryByText("크게")).toBeNull();
  fireEvent.keyDown(dialog, { key: "End" });
  expect(deck.getByRole("button", { name: "발표 마치기" })).toBeVisible();
  fireEvent.keyDown(dialog, { key: "Home" });
  expect(select).toHaveValue("0");
  expect(deck.getByRole("heading", { name: "발표" })).toBeVisible();
  fireEvent.change(select, { target: { value: "1" } });
  expect(deck.getByText("개요", { selector: "h2" })).toBeVisible();
  fireEvent.keyDown(dialog, { key: "ArrowLeft" });
  expect(deck.getByRole("heading", { name: "발표" })).toBeVisible();
  cancel(dialog);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(trigger).toHaveFocus();
});

it("returns from a large code sample to the same slide before dismissing the presentation", async () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      return new DOMRect(
        0,
        0,
        600,
        this.matches("[data-code-block]") ? 800 : 30,
      );
    },
  );
  render(<Example />);
  fireEvent.click(screen.getByText("열기"));
  const dialog = screen.getByRole("dialog");
  await waitFor(() =>
    expect(within(dialog).getAllByRole("option").length).toBeGreaterThan(2),
  );
  fireEvent.keyDown(dialog, { key: "End" });
  const expand = await within(dialog).findByRole("button", {
    name: "코드 전체 보기",
  });
  expand.focus();
  fireEvent.click(expand);
  const viewer = screen.getByRole("dialog", { name: "코드 전체 보기" });
  expect(within(viewer).getByText("console.log(42)")).toBeVisible();
  cancel(viewer);
  expect(expand).toHaveFocus();
  expect(screen.getByRole("dialog")).toBe(dialog);
  fireEvent.click(within(dialog).getByRole("button", { name: "발표 마치기" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});
