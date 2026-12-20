import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetViewerSubscription = vi.fn();
const mockCreateNote = vi.fn();
const mockUpdateNote = vi.fn();
const mockToggleStar = vi.fn();
const mockDeleteNote = vi.fn();
const mockGenerateAiSummary = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@/src/infrastructure/repositories/SupabaseAccessRepository", () => ({
  SupabaseAccessRepository: class {
    getViewerSubscription = mockGetViewerSubscription;
  },
}));

vi.mock("@/src/infrastructure/repositories/SupabaseNoteRepository", () => ({
  SupabaseNoteRepository: class {
    getWorkspaceNotes = vi.fn();
    createNote = mockCreateNote;
    updateNote = mockUpdateNote;
    toggleStar = mockToggleStar;
    deleteNote = mockDeleteNote;
    generateAiSummary = mockGenerateAiSummary;
  },
}));

import {
  createNoteAction,
  deleteNoteAction,
  toggleStarAction,
  updateNoteAction,
} from "./actions";

describe("Note Server Actions paid access enforcement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks create, update, toggleStar, and delete for unpaid users", async () => {
    mockGetViewerSubscription.mockResolvedValue({
      userId: "user-1",
      subscription: { planId: "free", status: "active" },
    });

    const formData = new FormData();
    formData.set("title", "무료 유저 노트");
    formData.set("content", "본문");

    const createRes = await createNoteAction(formData);
    expect(createRes.success).toBe(false);
    expect(createRes.error).toContain("유료 구독");
    expect(mockCreateNote).not.toHaveBeenCalled();

    const updateRes = await updateNoteAction({
      noteId: "n1",
      title: "수정",
      content: "본문",
      rawTags: "",
    });
    expect(updateRes.success).toBe(false);
    expect(mockUpdateNote).not.toHaveBeenCalled();

    const starRes = await toggleStarAction("n1", true);
    expect(starRes.success).toBe(false);
    expect(mockToggleStar).not.toHaveBeenCalled();

    const deleteRes = await deleteNoteAction("n1");
    expect(deleteRes.success).toBe(false);
    expect(mockDeleteNote).not.toHaveBeenCalled();
  });

  it("allows create, update, and delete once user has an active paid subscription", async () => {
    mockGetViewerSubscription.mockResolvedValue({
      userId: "user-1",
      subscription: { planId: "pro", status: "active" },
    });
    mockCreateNote.mockResolvedValue({ success: true, noteId: "n-new" });
    mockUpdateNote.mockResolvedValue({ success: true, noteId: "n1" });
    mockDeleteNote.mockResolvedValue({ success: true, noteId: "n1" });

    const formData = new FormData();
    formData.set("title", "유료 유저 노트");
    formData.set("content", "결제 후 작성한 노트");

    const createRes = await createNoteAction(formData);
    expect(createRes).toEqual({ success: true, noteId: "n-new" });

    const updateRes = await updateNoteAction({
      noteId: "n1",
      title: "수정된 노트",
      content: "수정 내용",
      rawTags: "태그1",
    });
    expect(updateRes).toEqual({ success: true, noteId: "n1" });

    const deleteRes = await deleteNoteAction("n1");
    expect(deleteRes).toEqual({ success: true, noteId: "n1" });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/notes");
  });
});
