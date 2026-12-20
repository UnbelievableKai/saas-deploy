import { describe, expect, it, vi } from "vitest";
import type { INoteRepository } from "@/src/domain/repositories/INoteRepository";
import { NoteUseCases } from "./NoteUseCases";

function createMockRepo(): INoteRepository {
  return {
    getWorkspaceNotes: vi.fn().mockResolvedValue({
      isAuthenticated: true,
      workspaceId: "w1",
      folders: [],
      notes: [],
    }),
    createNote: vi.fn().mockResolvedValue({
      success: true,
      noteId: "n-new",
    }),
    updateNote: vi.fn().mockResolvedValue({
      success: true,
      noteId: "n1",
    }),
    toggleStar: vi.fn().mockResolvedValue({ success: true }),
    deleteNote: vi.fn().mockResolvedValue({ success: true }),
    generateAiSummary: vi.fn().mockResolvedValue({
      success: true,
      summary: {
        modelName: "CloudNote AI v3.4",
        summaryPoints: ["요약 1", "요약 2", "요약 3"],
        extractedKeywords: ["AI"],
      },
    }),
  };
}

describe("NoteUseCases", () => {
  it("validates empty title when creating a note", async () => {
    const repo = createMockRepo();
    const useCases = new NoteUseCases(repo);

    const res = await useCases.createNote({
      title: "   ",
      content: "본문",
      folderId: "f1",
      rawTags: "기획",
    });

    expect(res.success).toBe(false);
    expect(res.error).toContain("제목");
    expect(repo.createNote).not.toHaveBeenCalled();
  });

  it("creates a note with parsed tags and excerpt", async () => {
    const repo = createMockRepo();
    const useCases = new NoteUseCases(repo);

    const res = await useCases.createNote({
      title: "신규 전략 노트",
      content: "핵심 내용을 정리합니다.",
      folderId: "f1",
      rawTags: "#기획, AI",
    });

    expect(res.success).toBe(true);
    expect(repo.createNote).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "신규 전략 노트",
        tags: ["기획", "AI"],
      })
    );
  });

  it("validates empty title and updates a note with parsed tags and excerpt", async () => {
    const repo = createMockRepo();
    const useCases = new NoteUseCases(repo);

    const invalidRes = await useCases.updateNote({
      noteId: "n1",
      title: "  ",
      content: "수정 본문",
      rawTags: "수정",
    });
    expect(invalidRes.success).toBe(false);
    expect(repo.updateNote).not.toHaveBeenCalled();

    const validRes = await useCases.updateNote({
      noteId: "n1",
      title: "수정된 노트 제목",
      content: "수정된 본문 내용입니다.",
      rawTags: "#업데이트, 전략",
    });
    expect(validRes.success).toBe(true);
    expect(repo.updateNote).toHaveBeenCalledWith(
      expect.objectContaining({
        noteId: "n1",
        title: "수정된 노트 제목",
        content: "수정된 본문 내용입니다.",
        tags: ["업데이트", "전략"],
      })
    );
  });

  it("delegates workspace fetch, star toggle, delete, and AI summary", async () => {
    const repo = createMockRepo();
    const useCases = new NoteUseCases(repo);

    expect((await useCases.getWorkspaceNotes()).workspaceId).toBe("w1");
    expect((await useCases.toggleStar("n1", true)).success).toBe(true);
    expect((await useCases.deleteNote("n1")).success).toBe(true);
    expect(
      (await useCases.generateAiSummary("n1", "제목", "본문")).success
    ).toBe(true);
  });
});
