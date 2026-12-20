"use client";

import {
  formatShortDate,
  type NoteCategoryFilter,
  type NoteItem,
} from "@/src/domain/entities/Note";

interface NoteListPanelProps {
  notes: NoteItem[];
  totalCount: number;
  selectedNoteId: string | null;
  category: NoteCategoryFilter;
  searchQuery: string;
  onSelectNote: (noteId: string) => void;
  onCategoryChange: (category: NoteCategoryFilter) => void;
  onSearchChange: (query: string) => void;
  onOpenNewModal: () => void;
}

const FILTER_CHIPS: Array<{ key: NoteCategoryFilter; label: string }> = [
  { key: "all", label: "전체" },
  { key: "work", label: "업무" },
  { key: "idea", label: "아이디어" },
  { key: "personal", label: "개인" },
];

export function NoteListPanel({
  notes,
  totalCount,
  selectedNoteId,
  category,
  searchQuery,
  onSelectNote,
  onCategoryChange,
  onSearchChange,
  onOpenNewModal,
}: NoteListPanelProps) {
  return (
    <section className="col-span-12 lg:col-span-4 flex flex-col h-full bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
      {/* Panel Header */}
      <div className="p-space-lg flex items-center justify-between gap-space-sm bg-surface-container-lowest">
        <div className="flex items-center gap-space-xs">
          <h2 className="text-headline-sm text-on-surface font-bold tracking-tight">
            내 노트
          </h2>
          <span className="text-label-sm px-space-xs py-0.5 rounded-full bg-surface-container-high text-secondary font-semibold">
            {totalCount}개
          </span>
        </div>
        <button
          className="flex items-center gap-1.5 px-space-md py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-label-md transition-all shadow-sm active:scale-95 cursor-pointer"
          onClick={onOpenNewModal}
          type="button"
        >
          <span className="material-symbols-outlined text-[16px]">add</span>
          <span>새 노트</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="px-space-lg pb-space-md space-y-space-md bg-surface-container-lowest">
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-outline text-[18px] pointer-events-none">
            search
          </span>
          <input
            className="w-full pl-9 pr-10 py-2 text-body-sm bg-surface-container-low text-on-surface rounded-lg placeholder:text-outline focus:outline-none focus:bg-surface-container focus:ring-2 focus:ring-primary/20 transition-all"
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="노트 검색 또는 태그 검색..."
            type="text"
            value={searchQuery}
          />
          <span className="absolute right-2.5 px-1.5 py-0.5 text-[10px] font-mono text-secondary bg-surface-container-highest rounded">
            ⌘K
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-label-sm">
          {FILTER_CHIPS.map((chip) => {
            const active = category === chip.key;
            return (
              <button
                key={chip.key}
                className={
                  active
                    ? "px-3 py-1 rounded-full bg-primary text-on-primary font-medium shrink-0 shadow-sm cursor-pointer"
                    : "px-3 py-1 rounded-full bg-surface-container text-secondary hover:text-on-surface hover:bg-surface-container-high transition-colors shrink-0 cursor-pointer"
                }
                onClick={() => onCategoryChange(chip.key)}
                type="button"
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Note List */}
      <div className="flex-1 overflow-y-auto px-space-md pb-space-lg space-y-2">
        {notes.length === 0 ? (
          <div className="py-12 text-center text-body-sm text-secondary">
            조건에 맞는 노트가 없습니다.
          </div>
        ) : (
          notes.map((note) => {
            const isSelected = note.id === selectedNoteId;
            return (
              <article
                key={note.id}
                className={
                  isSelected
                    ? "relative p-space-md rounded-lg bg-surface-container cursor-pointer transition-all shadow-sm"
                    : "p-space-md rounded-lg bg-surface-container-lowest hover:bg-surface-container-low cursor-pointer transition-all"
                }
                onClick={() => onSelectNote(note.id)}
              >
                {isSelected && (
                  <div className="absolute left-0 top-2 bottom-2 w-1 bg-primary rounded-r-full" />
                )}
                <div
                  className={`flex items-start justify-between gap-space-xs ${
                    isSelected ? "pl-2" : ""
                  }`}
                >
                  <h3
                    className={`text-label-md text-on-surface line-clamp-1 ${
                      isSelected ? "font-bold" : "font-semibold"
                    }`}
                  >
                    {note.title}
                  </h3>
                  <span
                    className={`text-[11px] shrink-0 ${
                      isSelected
                        ? "text-primary font-semibold"
                        : "text-secondary"
                    }`}
                  >
                    {note.relativeUpdatedAt}
                  </span>
                </div>
                <p
                  className={`text-body-sm text-on-surface-variant line-clamp-2 mt-1 ${
                    isSelected ? "pl-2" : ""
                  }`}
                >
                  {note.excerpt}
                </p>
                <div
                  className={`flex items-center gap-1.5 mt-2.5 flex-wrap ${
                    isSelected ? "pl-2" : ""
                  }`}
                >
                  {note.tags.slice(0, 3).map((tag, idx) => (
                    <span
                      key={tag}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                        isSelected && idx === 0
                          ? "bg-primary-fixed text-on-primary-fixed"
                          : isSelected && idx === 1
                            ? "bg-tertiary-fixed text-on-tertiary-fixed"
                            : "bg-surface-container text-secondary"
                      }`}
                    >
                      #{tag}
                    </span>
                  ))}
                  <span className="ml-auto font-mono text-[11px] text-secondary">
                    {formatShortDate(note.createdAt)}
                  </span>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
