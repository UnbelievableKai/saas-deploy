export type FolderCategoryKey = "work" | "idea" | "personal" | "wiki" | "custom";
export type NoteCategoryFilter = "all" | "work" | "idea" | "personal";

export interface FolderItem {
  id: string;
  name: string;
  categoryKey: FolderCategoryKey;
}

export interface NoteAiSummary {
  modelName: string;
  summaryPoints: string[];
  extractedKeywords: string[];
}

export interface NoteItem {
  id: string;
  workspaceId: string;
  folderId: string | null;
  categoryKey: FolderCategoryKey;
  title: string;
  content: string;
  excerpt: string;
  tags: string[];
  isStarred: boolean;
  authorName: string;
  createdAt: string;
  updatedAt: string;
  relativeUpdatedAt: string;
  aiSummary: NoteAiSummary | null;
}

export interface NotesWorkspaceData {
  isAuthenticated: boolean;
  workspaceId: string | null;
  folders: FolderItem[];
  notes: NoteItem[];
}

export interface CreateNoteParams {
  title: string;
  content: string;
  folderId: string | null;
  tags: string[];
  excerpt: string;
}

export interface CreateNoteInput {
  title: string;
  content: string;
  folderId: string | null;
  rawTags: string;
}

export interface UpdateNoteParams {
  noteId: string;
  title: string;
  content: string;
  tags: string[];
  excerpt: string;
}

export interface UpdateNoteInput {
  noteId: string;
  title: string;
  content: string;
  rawTags: string;
}

export interface NoteMutationResult {
  success: boolean;
  noteId?: string;
  error?: string;
  summary?: NoteAiSummary;
}

export function extractExcerpt(markdown: string, maxLength = 120): string {
  const plain = markdown
    .replace(/[#*_`>[\]()-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength)}...`;
}

export function parseTagInput(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(",")) {
    const cleaned = part.trim().replace(/^#+/, "").trim();
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      result.push(cleaned);
    }
  }
  return result;
}

export function filterNotes(
  notes: NoteItem[],
  category: NoteCategoryFilter,
  query: string
): NoteItem[] {
  const normalizedQuery = query.trim().toLowerCase().replace(/^#/, "");

  return notes.filter((note) => {
    if (category !== "all" && note.categoryKey !== category) {
      return false;
    }
    if (!normalizedQuery) return true;

    return (
      note.title.toLowerCase().includes(normalizedQuery) ||
      note.content.toLowerCase().includes(normalizedQuery) ||
      note.tags.some((t) => t.toLowerCase().includes(normalizedQuery))
    );
  });
}

export function formatShortDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}.${m}.${day}`;
}
