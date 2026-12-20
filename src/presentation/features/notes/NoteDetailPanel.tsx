"use client";

import { useState, useTransition } from "react";
import {
  deleteNoteAction,
  generateAiSummaryAction,
  toggleStarAction,
  updateNoteAction,
} from "@/app/notes/actions";
import { formatKoreanDate } from "@/src/domain/entities/Dashboard";
import {
  extractExcerpt,
  parseTagInput,
  type NoteAiSummary,
  type NoteItem,
} from "@/src/domain/entities/Note";
import { StatusPill } from "@/src/presentation/components/StatusPill";

interface NoteDetailPanelProps {
  note: NoteItem | null;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onStarToggled: (noteId: string, nextStarred: boolean) => void;
  onSummaryGenerated: (noteId: string, summary: NoteAiSummary) => void;
  onUpdated: (
    noteId: string,
    patch: Pick<NoteItem, "title" | "content" | "tags" | "excerpt">
  ) => void;
  onDeleted: (noteId: string) => void;
}

export function NoteDetailPanel({
  note,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onStarToggled,
  onSummaryGenerated,
  onUpdated,
  onDeleted,
}: NoteDetailPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  if (!note) {
    return (
      <section className="col-span-12 lg:col-span-8 flex flex-col items-center justify-center h-full bg-surface-container-lowest rounded-xl shadow-sm p-8 text-center">
        <span className="material-symbols-outlined text-outline text-4xl mb-2">
          description
        </span>
        <p className="text-headline-sm text-on-surface font-semibold">
          노트를 선택하거나 새 노트를 작성하세요
        </p>
      </section>
    );
  }

  function handleStartEdit() {
    if (!note) return;
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditTags(note.tags.join(", "));
    setEditError(null);
    setIsEditing(true);
  }

  function handleCancelEdit() {
    setIsEditing(false);
    setEditError(null);
  }

  function handleSaveEdit() {
    if (!note) return;
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setEditError("노트 제목을 입력해주세요.");
      return;
    }

    const noteId = note.id;
    const trimmedContent = editContent.trim();
    const rawTags = editTags;

    setEditError(null);
    startTransition(async () => {
      const res = await updateNoteAction({
        noteId,
        title: trimmedTitle,
        content: trimmedContent,
        rawTags,
      });

      if (!res.success) {
        setEditError(res.error ?? "노트 수정 중 오류가 발생했습니다.");
        return;
      }

      onUpdated(noteId, {
        title: trimmedTitle,
        content: trimmedContent,
        tags: parseTagInput(rawTags),
        excerpt: extractExcerpt(trimmedContent || trimmedTitle),
      });
      setIsEditing(false);
    });
  }

  function handleToggleStar() {
    if (!note) return;
    const next = !note.isStarred;
    onStarToggled(note.id, next);
    startTransition(async () => {
      await toggleStarAction(note.id, next);
    });
  }

  function handleAiSummary() {
    if (!note) return;
    startTransition(async () => {
      const res = await generateAiSummaryAction(
        note.id,
        note.title,
        note.content
      );
      if (res.success && res.summary) {
        onSummaryGenerated(note.id, res.summary);
      }
    });
  }

  function handleDelete() {
    if (!note) return;
    startTransition(async () => {
      const res = await deleteNoteAction(note.id);
      if (res.success) {
        setIsEditing(false);
        onDeleted(note.id);
      }
    });
  }

  return (
    <section className="col-span-12 lg:col-span-8 flex flex-col h-full bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
      {/* Note Toolbar */}
      <div className="h-14 px-space-xl flex items-center justify-between gap-space-md bg-surface-container-lowest border-b border-surface-container shrink-0">
        <div className="flex items-center gap-space-xs">
          <button
            className="p-1.5 rounded-lg text-secondary hover:bg-surface-container hover:text-on-surface disabled:opacity-40 transition-colors cursor-pointer"
            disabled={!hasPrev}
            onClick={() => {
              setIsEditing(false);
              onPrev();
            }}
            title="이전 노트"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">
              arrow_back
            </span>
          </button>
          <button
            className="p-1.5 rounded-lg text-secondary hover:bg-surface-container hover:text-on-surface disabled:opacity-40 transition-colors cursor-pointer"
            disabled={!hasNext}
            onClick={() => {
              setIsEditing(false);
              onNext();
            }}
            title="다음 노트"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">
              arrow_forward
            </span>
          </button>
          <div className="h-4 w-px bg-surface-container-high mx-1" />
          <StatusPill pulse variant="primary">
            클라우드 동기화 완료
          </StatusPill>
        </div>

        <div className="flex items-center gap-space-xs">
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container text-primary text-label-md font-semibold hover:bg-surface-container-high disabled:opacity-60 transition-all cursor-pointer"
            disabled={isPending}
            onClick={handleAiSummary}
            type="button"
          >
            <span className="material-symbols-outlined text-[16px] text-primary">
              auto_awesome
            </span>
            <span>{isPending ? "분석 중..." : "AI 요약"}</span>
          </button>
          <button
            className={`p-1.5 rounded-lg hover:bg-surface-container transition-colors cursor-pointer ${
              isEditing ? "text-primary bg-surface-container" : "text-secondary"
            }`}
            disabled={isPending}
            onClick={isEditing ? handleCancelEdit : handleStartEdit}
            title="노트 수정"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">edit</span>
          </button>
          <button
            className={`p-1.5 rounded-lg hover:bg-surface-container transition-colors cursor-pointer ${
              note.isStarred ? "text-primary" : "text-secondary"
            }`}
            onClick={handleToggleStar}
            title="즐겨찾기"
            type="button"
          >
            <span
              className={`material-symbols-outlined text-[18px] ${
                note.isStarred ? "material-symbols-filled" : ""
              }`}
            >
              star
            </span>
          </button>
          <button
            className="p-1.5 rounded-lg text-secondary hover:bg-error-container hover:text-on-error-container transition-colors cursor-pointer"
            disabled={isPending}
            onClick={handleDelete}
            title="노트 삭제"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">
              delete
            </span>
          </button>
        </div>
      </div>

      {/* Document Content Area */}
      <div className="flex-1 overflow-y-auto px-space-xl py-space-xl">
        <div className="max-w-[760px] mx-auto space-y-space-xl">
          {isEditing ? (
            <div className="space-y-space-md bg-surface-container-low p-space-lg rounded-xl">
              <div>
                <label
                  className="block text-label-md font-semibold text-on-surface mb-1.5"
                  htmlFor="edit-note-title"
                >
                  노트 제목 수정
                </label>
                <input
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface text-headline-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary-container"
                  id="edit-note-title"
                  onChange={(e) => setEditTitle(e.target.value)}
                  type="text"
                  value={editTitle}
                />
              </div>

              <div>
                <label
                  className="block text-label-md font-semibold text-on-surface mb-1.5"
                  htmlFor="edit-note-tags"
                >
                  태그 (쉼표로 구분)
                </label>
                <input
                  className="w-full px-3.5 py-2 rounded-lg bg-surface-container-lowest text-on-surface text-body-sm focus:outline-none focus:ring-2 focus:ring-primary-container"
                  id="edit-note-tags"
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="기획, AI, 로드맵"
                  type="text"
                  value={editTags}
                />
              </div>

              <div>
                <label
                  className="block text-label-md font-semibold text-on-surface mb-1.5"
                  htmlFor="edit-note-content"
                >
                  노트 내용 수정
                </label>
                <textarea
                  className="w-full min-h-[220px] px-3.5 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface text-body-md leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary-container resize-y"
                  id="edit-note-content"
                  onChange={(e) => setEditContent(e.target.value)}
                  value={editContent}
                />
              </div>

              {editError && (
                <p className="text-body-sm text-error font-medium">
                  {editError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  className="px-4 py-2 rounded-lg bg-surface-container text-on-surface text-label-md hover:bg-surface-container-high transition-colors cursor-pointer"
                  disabled={isPending}
                  onClick={handleCancelEdit}
                  type="button"
                >
                  취소
                </button>
                <button
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary text-label-md font-semibold hover:bg-primary-container transition-colors disabled:opacity-60 cursor-pointer"
                  disabled={isPending}
                  onClick={handleSaveEdit}
                  type="button"
                >
                  {isPending ? "저장 중..." : "수정 저장"}
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Metadata Header */}
              <div className="space-y-space-sm">
                <div className="flex items-center gap-2 flex-wrap">
                  {note.tags.map((tag, idx) => (
                    <span
                      key={tag}
                      className={`px-2 py-0.5 rounded-md text-label-sm font-semibold ${
                        idx === 0
                          ? "bg-primary-fixed text-on-primary-fixed"
                          : idx === 1
                            ? "bg-tertiary-fixed text-on-tertiary-fixed"
                            : "bg-secondary-fixed text-on-secondary-fixed"
                      }`}
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
                <h1 className="text-headline-xl text-on-surface font-bold tracking-tight">
                  {note.title}
                </h1>
                <div className="flex items-center gap-3 text-body-sm text-secondary flex-wrap">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">
                      calendar_today
                    </span>
                    {formatKoreanDate(note.createdAt)} 작성
                  </span>
                  <span>•</span>
                  <span className="text-on-surface-variant font-medium">
                    최종 수정 {note.relativeUpdatedAt} ({note.authorName})
                  </span>
                </div>
              </div>

              {/* AI Summary Box */}
              {note.aiSummary && (
                <div className="p-space-lg rounded-xl bg-surface-container-low shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[20px]">
                        auto_awesome
                      </span>
                      <span className="text-label-md font-bold text-primary">
                        CloudNote AI 핵심 3줄 요약
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-secondary">
                      모델: {note.aiSummary.modelName}
                    </span>
                  </div>
                  <ul className="space-y-1.5 pt-1 pl-1 text-body-md text-on-surface leading-relaxed">
                    {note.aiSummary.summaryPoints.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-semibold text-primary">
                          {idx + 1}.
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Note Body */}
              <div className="space-y-space-lg text-on-surface">
                <div className="space-y-2">
                  <h2 className="text-headline-md text-on-surface font-bold tracking-tight">
                    1. 문서 본문
                  </h2>
                  <p className="text-body-lg text-on-surface-variant leading-relaxed whitespace-pre-wrap">
                    {note.content}
                  </p>
                </div>

                {/* Visual KPI Metric Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-md py-space-xs">
                  <div className="p-space-md rounded-lg bg-surface-container shadow-sm space-y-1">
                    <div className="text-label-sm text-secondary font-semibold uppercase">
                      목표 WAU 성장률
                    </div>
                    <div className="text-headline-lg font-bold text-primary">
                      +34.8%
                    </div>
                    <div className="text-[12px] text-on-surface-variant">
                      이전 분기 대비 가파른 견인
                    </div>
                  </div>
                  <div className="p-space-md rounded-lg bg-surface-container shadow-sm space-y-1">
                    <div className="text-label-sm text-secondary font-semibold uppercase">
                      AI 기능 도입율
                    </div>
                    <div className="text-headline-lg font-bold text-tertiary">
                      78.2%
                    </div>
                    <div className="text-[12px] text-on-surface-variant">
                      베타 테스터 420명 대상
                    </div>
                  </div>
                  <div className="p-space-md rounded-lg bg-surface-container shadow-sm space-y-1">
                    <div className="text-label-sm text-secondary font-semibold uppercase">
                      동기화 지연시간
                    </div>
                    <div className="text-headline-lg font-bold text-on-surface">
                      42ms
                    </div>
                    <div className="text-[12px] text-on-surface-variant">
                      CRDT P99 레이턴시 통과
                    </div>
                  </div>
                </div>

                {/* In-line Callout */}
                <div className="p-space-md rounded-lg bg-surface-container-high flex items-start gap-space-md">
                  <span className="material-symbols-outlined text-primary text-[20px] mt-0.5">
                    info
                  </span>
                  <div className="space-y-1">
                    <p className="text-label-md font-bold text-on-surface">
                      클라우드 실시간 동기화 활성
                    </p>
                    <p className="text-body-sm text-on-surface-variant">
                      모든 변경 사항은 Supabase PostgreSQL과 RLS 보안 정책 아래
                      안전하게 저장됩니다.
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
