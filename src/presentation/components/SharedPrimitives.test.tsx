import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AlertBanner } from "./AlertBanner";
import { MaterialIcon } from "./MaterialIcon";
import { Modal } from "./Modal";
import { ProgressBar } from "./ProgressBar";
import { SegmentedTabs } from "./SegmentedTabs";
import { StatusPill } from "./StatusPill";
import { UserAvatar } from "./UserAvatar";

describe("Shared UI primitives", () => {
  it("renders MaterialIcon, AlertBanner variants, StatusPill, UserAvatar, and ProgressBar", () => {
    render(
      <div>
        <MaterialIcon filled name="star" />
        <AlertBanner variant="error">에러 메시지</AlertBanner>
        <AlertBanner action={<button type="button">확인</button>} variant="info">
          안내 메시지
        </AlertBanner>
        <StatusPill pulse variant="success">
          활성
        </StatusPill>
        <UserAvatar name="홍길동" />
        <UserAvatar name="김민수" src="https://example.com/a.png" />
        <ProgressBar leftLabel="50% 사용" percent={50} rightLabel="100 GB" />
      </div>
    );

    expect(screen.getByRole("alert")).toHaveTextContent("에러 메시지");
    expect(screen.getByRole("status")).toHaveTextContent("안내 메시지");
    expect(screen.getByText("활성")).toBeInTheDocument();
    expect(screen.getByLabelText("홍길동")).toHaveTextContent("홍");
    expect(screen.getByAltText("김민수")).toBeInTheDocument();
    expect(screen.getByText("50% 사용")).toBeInTheDocument();
  });

  it("handles Modal open, ESC close, and backdrop click", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Modal
        footer={<button type="button">저장</button>}
        isOpen
        onClose={onClose}
        title="공통 모달"
        titleIcon="info"
      >
        <p>모달 본문</p>
      </Modal>
    );

    expect(screen.getByText("공통 모달")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("dialog"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("switches SegmentedTabs options and displays optional badge", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SegmentedTabs
        onChange={onChange}
        options={[
          { value: "a", label: "탭 A" },
          { value: "b", label: "탭 B", badge: "NEW" },
        ]}
        value="a"
      />
    );

    expect(screen.getByText("NEW")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /탭 B/ }));
    expect(onChange).toHaveBeenCalledWith("b");
  });
});
