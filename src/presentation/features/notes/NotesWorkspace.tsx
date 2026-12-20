"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  filterNotes,
  type NoteAiSummary,
  type NoteCategoryFilter,
  type NoteItem,
  type NotesWorkspaceData,
} from "@/src/domain/entities/Note";
import { AlertBanner } from "@/src/presentation/components/AlertBanner";
import { NewNoteModal } from "./NewNoteModal";
import { NoteDetailPanel } from "./NoteDetailPanel";
import { NoteListPanel } from "./NoteListPanel";

interface NotesWorkspaceProps {
  initialData: NotesWorkspaceData;
  initialOpenNewModal?: boolean;
}

export function NotesWorkspace({
  initialData,
  initialOpenNewModal = false,
}: NotesWorkspaceProps) {
  const [notes, setNotes] = useState<NoteItem[]>(initialData.notes);
  const [category, setCategory] = useState<NoteCategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    initialData.notes[0]?.id ?? null
  );
  const [isModalOpen, setIsModalOpen] = useState(initialOpenNewModal);

  const filteredNotes = useMemo(
    () => filterNotes(notes, category, searchQuery),
    [notes, category, searchQuery]
  );

  const activeNoteIndex = filteredNotes.findIndex(
    (n) => n.id === selectedNoteId
  );
  const selectedNote =
    activeNoteIndex >= 0
      ? filteredNotes[activeNoteIndex]
      : (filteredNotes[0] ?? null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setIsModalOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleStarToggled(noteId: string, nextStarred: boolean) {
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, isStarred: nextStarred } : n))
    );
  }

  function handleSummaryGenerated(noteId: string, summary: NoteAiSummary) {
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, aiSummary: summary } : n))
    );
  }

  function handleUpdated(
    noteId: string,
    patch: Pick<NoteItem, "title" | "content" | "tags" | "excerpt">
  ) {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId
          ? {
              ...n,
              ...patch,
              relativeUpdatedAt: "방금 전",
            }
          : n
      )
    );
  }

  function handleDeleted(noteId: string) {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    if (selectedNoteId === noteId) {
      setSelectedNoteId(null);
    }
  }

  return (
    <div className="flex flex-col w-full h-[calc(100vh-4rem)] p-margin-desktop gap-4 overflow-hidden">
      {!initialData.isAuthenticated && (
        <AlertBanner
          action={
            <Link
              className="px-3 py-1 rounded-lg bg-primary text-on-primary text-label-sm font-semibold hover:bg-primary-container"
              href="/auth"
            >
              로그인하기
            </Link>
          }
          className="rounded-xl px-4 py-2.5 shrink-0"
          variant="info"
        >
          미리보기 모드입니다. 로그인하면 내 Supabase 워크스페이스 노트를
          생성·저장할 수 있습니다.
        </AlertBanner>
      )}

      <div className="grid grid-cols-12 gap-gutter-desktop flex-1 min-h-0">
        <NoteListPanel
          category={category}
          notes={filteredNotes}
          onCategoryChange={setCategory}
          onOpenNewModal={() => setIsModalOpen(true)}
          onSearchChange={setSearchQuery}
          onSelectNote={setSelectedNoteId}
          searchQuery={searchQuery}
          selectedNoteId={selectedNote?.id ?? null}
          totalCount={notes.length}
        />

        <NoteDetailPanel
          hasNext={
            activeNoteIndex >= 0 && activeNoteIndex < filteredNotes.length - 1
          }
          hasPrev={activeNoteIndex > 0}
          note={selectedNote}
          onDeleted={handleDeleted}
          onNext={() => {
            if (activeNoteIndex < filteredNotes.length - 1) {
              setSelectedNoteId(filteredNotes[activeNoteIndex + 1].id);
            }
          }}
          onPrev={() => {
            if (activeNoteIndex > 0) {
              setSelectedNoteId(filteredNotes[activeNoteIndex - 1].id);
            }
          }}
          onStarToggled={handleStarToggled}
          onSummaryGenerated={handleSummaryGenerated}
          onUpdated={handleUpdated}
        />
      </div>

      <NewNoteModal
        folders={initialData.folders}
        isAuthenticated={initialData.isAuthenticated}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => {
          // Server action calls revalidatePath("/notes")
        }}
      />
    </div>
  );
}
