import {
  extractExcerpt,
  parseTagInput,
  type CreateNoteInput,
  type NoteMutationResult,
  type NotesWorkspaceData,
  type UpdateNoteInput,
} from "@/src/domain/entities/Note";
import type { INoteRepository } from "@/src/domain/repositories/INoteRepository";

export class NoteUseCases {
  constructor(private readonly noteRepository: INoteRepository) {}

  async getWorkspaceNotes(): Promise<NotesWorkspaceData> {
    return this.noteRepository.getWorkspaceNotes();
  }

  async createNote(input: CreateNoteInput): Promise<NoteMutationResult> {
    const title = input.title.trim();
    if (!title) {
      return { success: false, error: "노트 제목을 입력해주세요." };
    }

    const content = input.content.trim();
    const tags = parseTagInput(input.rawTags);
    const excerpt = extractExcerpt(content || title);

    return this.noteRepository.createNote({
      title,
      content,
      folderId: input.folderId,
      tags,
      excerpt,
    });
  }

  async updateNote(input: UpdateNoteInput): Promise<NoteMutationResult> {
    const title = input.title.trim();
    if (!title) {
      return { success: false, error: "노트 제목을 입력해주세요." };
    }

    const content = input.content.trim();
    const tags = parseTagInput(input.rawTags);
    const excerpt = extractExcerpt(content || title);

    return this.noteRepository.updateNote({
      noteId: input.noteId,
      title,
      content,
      tags,
      excerpt,
    });
  }

  async toggleStar(
    noteId: string,
    isStarred: boolean
  ): Promise<NoteMutationResult> {
    return this.noteRepository.toggleStar(noteId, isStarred);
  }

  async deleteNote(noteId: string): Promise<NoteMutationResult> {
    return this.noteRepository.deleteNote(noteId);
  }

  async generateAiSummary(
    noteId: string,
    title: string,
    content: string
  ): Promise<NoteMutationResult> {
    return this.noteRepository.generateAiSummary(noteId, title, content);
  }
}
