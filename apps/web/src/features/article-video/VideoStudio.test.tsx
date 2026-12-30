import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VideoStudio } from "./VideoStudio";
import { drawBrief } from "./paint";
import { encodeBrief } from "./encoder";

vi.mock("./paint", () => ({ drawBrief: vi.fn() }));
vi.mock("./encoder", () => ({ encodeBrief: vi.fn() }));
const article = {
  slug: "blog/post",
  title: "장면",
  description: "인트로",
  document: {
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "다음 문단" }] },
    ],
  },
};

function button(name: string) {
  return screen.getByRole("button", { name });
}
const makeURL = vi.fn(() => "blob:local");
const revoke = vi.fn();
beforeEach(() => {
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL = makeURL;
      static revokeObjectURL = revoke;
    },
  );
  vi.stubGlobal("VideoEncoder", class {});
  vi.stubGlobal("VideoFrame", class {});
});
afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("저자 영상 작업실", () => {
  it("edits scenes and invalidates stale downloads after a change", async () => {
    render(<VideoStudio {...article} />);
    fireEvent.click(button("글에서 장면 가져오기"));
    fireEvent.click(button("2장"));
    const input = screen.getByLabelText("장면 제목");
    expect(screen.getByLabelText("장면 설명")).toHaveValue("다음 문단");
    fireEvent.change(input, { target: { value: " " } });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(button("영상 만들기")).toBeDisabled();
    fireEvent.change(input, { target: { value: "본문 정리" } });
    fireEvent.change(screen.getByLabelText("장면 설명"), {
      target: { value: "수정한 문장" },
    });
    await waitFor(() =>
      expect(drawBrief).toHaveBeenLastCalledWith(
        expect.any(HTMLCanvasElement),
        [expect.anything(), { title: "본문 정리", body: "수정한 문장" }],
        1,
        0,
      ),
    );
    vi.mocked(encodeBrief).mockResolvedValueOnce(
      new Blob(["clip"], { type: "video/mp4" }),
    );
    fireEvent.click(button("영상 만들기"));
    const link = await screen.findByRole("link", { name: /영상 내려받기/ });
    expect(link).toHaveAttribute("download", "post-brief.mp4");
    expect(screen.getByLabelText("완성한 요약 영상")).toHaveAttribute(
      "src",
      "blob:local",
    );
    expect(
      screen.getByLabelText("세로형 요약 영상 미리보기"),
    ).not.toBeVisible();
    const player = screen.getByLabelText(
      "완성한 요약 영상",
    ) as HTMLVideoElement;
    expect(button("1장")).toHaveAttribute("aria-pressed", "true");
    player.currentTime = 6;
    fireEvent.timeUpdate(player);
    expect(button("2장")).toHaveAttribute("aria-pressed", "true");
    expect(input).toHaveValue("본문 정리");
    fireEvent.click(button("장면 보기"));
    expect(screen.getByLabelText("세로형 요약 영상 미리보기")).toBeVisible();
    fireEvent.click(button("완성본 보기"));
    const reopened = screen.getByLabelText(
      "완성한 요약 영상",
    ) as HTMLVideoElement;
    fireEvent.loadedMetadata(reopened);
    expect(reopened.currentTime).toBe(5);
    expect(screen.getByLabelText("완성한 요약 영상")).toBeVisible();
    fireEvent.change(input, { target: { value: "다시 편집" } });
    expect(link).not.toBeInTheDocument();
    expect(revoke).toHaveBeenCalledWith("blob:local");
    fireEvent.click(button("현재 글로 장면 다시 만들기"));
    expect(screen.getByLabelText("장면 제목")).toHaveValue("장면");
  });

  it("keeps the previous scenes if a replacement script is invalid and replaces them on apply", async () => {
    render(<VideoStudio {...article} />);
    fireEvent.click(button("글에서 장면 가져오기"));
    fireEvent.click(screen.getByText("원고 붙여넣기와 AI 편집 요청"));
    const input = await screen.findByLabelText("새 원고");
    fireEvent.change(input, { target: { value: "가".repeat(61) } });
    fireEvent.click(button("장면 전체 바꾸기"));
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("장면 제목")).toHaveValue("장면");
    fireEvent.change(input, { target: { value: "새 제목\n다듬은 문장" } });
    fireEvent.click(button("장면 전체 바꾸기"));
    expect(screen.getByLabelText("장면 제목")).toHaveValue("새 제목");
    expect(screen.getByLabelText("장면 설명")).toHaveValue("다듬은 문장");
    expect(
      screen.queryByRole("button", { name: "2장" }),
    ).not.toBeInTheDocument();
  });

  it("can still export captions when WebCodecs is unavailable", () => {
    vi.stubGlobal("VideoEncoder", undefined);
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const { rerender } = render(<VideoStudio {...article} title="" />);
    expect(button("글에서 장면 가져오기")).toBeDisabled();
    rerender(<VideoStudio {...article} />);
    fireEvent.click(button("글에서 장면 가져오기"));
    expect(screen.getByText(/자막과 원고만/)).toBeVisible();
    fireEvent.click(button("자막 저장"));
    expect(click).toHaveBeenCalledOnce();
    expect(click.mock.instances[0]).toHaveAttribute(
      "download",
      "post-brief.vtt",
    );
    expect(makeURL).toHaveBeenCalledWith(
      expect.objectContaining({ type: "text/vtt;charset=utf-8" }),
    );
  });

  it("keeps scene editing and subtitles available without a compatible encoder", async () => {
    vi.mocked(encodeBrief).mockRejectedValueOnce(
      new DOMException("codec", "NotSupportedError"),
    );
    render(<VideoStudio {...article} />);
    fireEvent.click(button("글에서 장면 가져오기"));
    fireEvent.click(button("영상 만들기"));
    expect(await screen.findByRole("alert")).toHaveTextContent("영상 코덱");
    expect(button("자막 저장")).toBeEnabled();
    expect(button("영상 만들기")).toBeEnabled();
    expect(screen.queryByRole("link", { name: /영상 내려받기/ })).toBeNull();
  });

  it("stops rendering on cancel and permits another recording", async () => {
    vi.mocked(encodeBrief)
      .mockImplementationOnce(
        (_canvas, _scenes, signal) =>
          new Promise((_resolve, reject) => {
            signal.addEventListener("abort", () =>
              reject(new Error("취소했어요.")),
            );
          }),
      )
      .mockResolvedValueOnce(new Blob(["clip"], { type: "video/webm" }));
    render(<VideoStudio {...article} />);
    fireEvent.click(button("글에서 장면 가져오기"));
    fireEvent.click(button("영상 만들기"));
    expect(screen.getByRole("progressbar")).toBeVisible();
    await waitFor(() => expect(encodeBrief).toHaveBeenCalledOnce());
    fireEvent.click(button("생성 취소"));
    expect(await screen.findByRole("alert")).toHaveTextContent("취소했어요.");
    fireEvent.click(button("영상 만들기"));
    expect(
      await screen.findByRole("link", { name: /영상 내려받기/ }),
    ).toHaveAttribute("download", "post-brief.webm");
  });
});
