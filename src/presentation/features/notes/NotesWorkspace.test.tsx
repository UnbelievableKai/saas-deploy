import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { NotesWorkspaceData } from "@/src/domain/entities/Note";
import { NotesWorkspace } from "./NotesWorkspace";

const mockUpdateNoteAction = vi.fn().mockResolvedValue({ success: true });

vi.mock("@/app/notes/actions", () => ({
  createNoteAction: vi.fn().mockResolvedValue({ success: true }),
  updateNoteAction: (...args: unknown[]) => mockUpdateNoteAction(...args),
  toggleStarAction: vi.fn().mockResolvedValue({ success: true }),
  deleteNoteAction: vi.fn().mockResolvedValue({ success: true }),
  generateAiSummaryAction: vi.fn().mockResolvedValue({
    success: true,
    summary: {
      modelName: "CloudNote AI v3.4",
      summaryPoints: ["요약 1", "요약 2", "요약 3"],
      extractedKeywords: ["기획"],
    },
  }),
}));

const WORKSPACE_DATA: NotesWorkspaceData = {
  isAuthenticated: true,
  workspaceId: "w1",
  folders: [
    { id: "f1", name: "업무 프로젝트 (Work Projects)", categoryKey: "work" },
    { id: "f2", name: "아이디어 & 브레인스토밍", categoryKey: "idea" },
  ],
  notes: [
    {
      id: "n1",
      workspaceId: "w1",
      folderId: "f1",
      categoryKey: "work",
      title: "2025 제품 로드맵 및 AI 도입 전략",
      content: "## 1. 개요 및 배경\n지능형 지식 허브로 진화합니다.",
      excerpt: "Q4 핵심 목표 및 클라우드 AI 자동 요약 파이프라인",
      tags: ["기획", "AI"],
      isStarred: true,
      authorName: "박준형 수석",
      createdAt: "2025-10-31T05:15:00Z",
      updatedAt: "2025-10-31T05:25:00Z",
      relativeUpdatedAt: "10분 전",
      aiSummary: {
        modelName: "GPT-4o Enterprise",
        summaryPoints: ["Q4 내 AI 자동 메모 분류 출시"],
        extractedKeywords: ["기획"],
      },
    },
    {
      id: "n2",
      workspaceId: "w1",
      folderId: "f2",
      categoryKey: "idea",
      title: "클라우드 인프라 비용 절감 아이디어",
      content: "AWS S3 수명주기 규칙 설정",
      excerpt: "AWS S3 수명주기 규칙 설정",
      tags: ["인프라"],
      isStarred: false,
      authorName: "김민수",
      createdAt: "2025-10-25T05:15:00Z",
      updatedAt: "2025-10-25T05:25:00Z",
      relativeUpdatedAt: "6일 전",
      aiSummary: null,
    },
  ],
};

describe("NotesWorkspace", () => {
  it("filters notes by category chip and opens/closes New Note modal", async () => {
    const user = userEvent.setup();
    render(<NotesWorkspace initialData={WORKSPACE_DATA} />);

    expect(screen.getByText("내 노트")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "2025 제품 로드맵 및 AI 도입 전략",
      })
    ).toBeInTheDocument();

    // Filter by '아이디어'
    await user.click(screen.getByRole("button", { name: "아이디어" }));
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "클라우드 인프라 비용 절감 아이디어",
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByText("2025 제품 로드맵 및 AI 도입 전략")
    ).not.toBeInTheDocument();

    // Open New Note modal
    await user.click(screen.getByRole("button", { name: /새 노트/ }));
    expect(screen.getByText("새 노트 작성")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "취소" }));
    expect(screen.queryByText("새 노트 작성")).not.toBeInTheDocument();
  });

  it("supports search, inline edit, star toggle, AI summary, delete, and creating a new note", async () => {
    const user = userEvent.setup();
    render(<NotesWorkspace initialData={WORKSPACE_DATA} />);

    // Search
    const searchInput = screen.getByPlaceholderText("노트 검색 또는 태그 검색...");
    await user.type(searchInput, "로드맵");
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "2025 제품 로드맵 및 AI 도입 전략",
      })
    ).toBeInTheDocument();
    await user.clear(searchInput);

    // Inline Edit Note
    await user.click(screen.getByTitle("노트 수정"));
    const editTitle = screen.getByLabelText("노트 제목 수정");
    await user.clear(editTitle);
    await user.type(editTitle, "수정된 로드맵 전략");
    const editContent = screen.getByLabelText("노트 내용 수정");
    await user.clear(editContent);
    await user.type(editContent, "수정된 본문입니다.");
    await user.click(screen.getByRole("button", { name: "수정 저장" }));

    await waitFor(() => {
      expect(mockUpdateNoteAction).toHaveBeenCalledWith(
        expect.objectContaining({
          noteId: "n1",
          title: "수정된 로드맵 전략",
          content: "수정된 본문입니다.",
        })
      );
      expect(
        screen.getByRole("heading", { level: 1, name: "수정된 로드맵 전략" })
      ).toBeInTheDocument();
    });

    // Next / Prev note
    await user.click(screen.getByTitle("다음 노트"));
    await user.click(screen.getByTitle("이전 노트"));

    // Star & AI Summary & Delete
    await user.click(screen.getByTitle("즐겨찾기"));
    await user.click(screen.getByRole("button", { name: /AI 요약/ }));
    await user.click(screen.getByTitle("노트 삭제"));

    // Open New Note modal and submit
    await user.click(screen.getByRole("button", { name: /새 노트/ }));
    await user.type(screen.getByLabelText("제목"), "테스트 노트");
    await user.type(screen.getByLabelText("태그"), "테스트, TDD");
    await user.type(screen.getByLabelText("내용"), "본문 내용");
    await user.click(screen.getByTitle("굵게"));
    await user.click(screen.getByTitle("기울임"));
    await user.click(screen.getByTitle("목록"));
    await user.click(screen.getByTitle("체크리스트"));
    await user.click(screen.getByTitle("코드 블록"));
    await user.click(screen.getByRole("button", { name: /저장하기/ }));
  }, 15000);
});
