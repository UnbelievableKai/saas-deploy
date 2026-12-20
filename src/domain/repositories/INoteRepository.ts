import type {
  CreateNoteParams,
  NoteMutationResult,
  NotesWorkspaceData,
  UpdateNoteParams,
} from "../entities/Note";

export interface INoteRepository {
  getWorkspaceNotes(): Promise<NotesWorkspaceData>;
  createNote(params: CreateNoteParams): Promise<NoteMutationResult>;
  updateNote(params: UpdateNoteParams): Promise<NoteMutationResult>;
  toggleStar(noteId: string, isStarred: boolean): Promise<NoteMutationResult>;
  deleteNote(noteId: string): Promise<NoteMutationResult>;
  generateAiSummary(
    noteId: string,
    title: string,
    content: string
  ): Promise<NoteMutationResult>;
}
