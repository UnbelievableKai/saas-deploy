"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createNoteAction } from "@/app/notes/actions";
import type { FolderItem } from "@/src/domain/entities/Note";
import { AlertBanner } from "@/src/presentation/components/AlertBanner";
import { MaterialIcon } from "@/src/presentation/components/MaterialIcon";
import { Modal } from "@/src/presentation/components/Modal";

interface NewNoteModalProps {
  isOpen: boolean;
  folders: FolderItem[];
  isAuthenticated: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function NewNoteModal({
  isOpen,
  folders,
  isAuthenticated,
  onClose,
  onCreated,
}: NewNoteModalProps) {
  const [title, setTitle] = useState("");
  const [folderId, setFolderId] = useState(folders[0]?.id ?? "");
  const [tags, setTags] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => titleInputRef.current?.focus(), 50);
    return () => clearTimeout(timer);
  }, [isOpen]);

  function insertSnippet(snippet: string) {
    setContent((prev) => (prev ? `${prev}${snippet}` : snippet));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.set("title", title);
    formData.set("folderId", folderId);
    formData.set("tags", tags);
    formData.set("content", content);

    startTransition(async () => {
      const result = await createNoteAction(formData);
      if (!result.success) {
        setError(result.error ?? "노트를 저장할 수 없습니다.");
        return;
      }
      setTitle("");
      setTags("");
      setContent("");
      onCreated();
      onClose();
    });
  }

  return (
    <Modal
      footer={
        <>
          <button
            className="px-4 py-2 rounded-lg bg-surface-container-lowest text-secondary text-label-md font-medium hover:bg-surface-container hover:text-on-surface transition-all shadow-sm cursor-pointer"
            onClick={onClose}
            type="button"
          >
            취소
          </button>
          <button
            className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-container disabled:opacity-60 text-on-primary text-label-md font-semibold transition-all shadow-sm active:scale-95 flex items-center gap-1.5 cursor-pointer"
            disabled={isPending}
            form="new-note-form"
            type="submit"
          >
            <MaterialIcon className="text-[16px]" name="check" />
            <span>{isPending ? "저장 중..." : "저장하기"}</span>
          </button>
        </>
      }
      isOpen={isOpen}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      title="새 노트 작성"
      titleIcon="post_add"
    >
      <form className="space-y-space-lg" id="new-note-form" onSubmit={handleSubmit}>
        {!isAuthenticated && (
          <AlertBanner variant="info">
            Supabase에 노트를 저장하려면 먼저 로그인해주세요.
          </AlertBanner>
        )}

        {error && <AlertBanner variant="error">{error}</AlertBanner>}

        {/* Title Input */}
        <div className="space-y-1.5">
          <label
            className="text-label-sm text-secondary font-semibold uppercase tracking-wider"
            htmlFor="noteTitle"
          >
            제목
          </label>
          <input
            ref={titleInputRef}
            className="w-full px-3.5 py-2.5 text-headline-sm text-on-surface placeholder:text-outline bg-surface-container-low rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-surface-container transition-all"
            id="noteTitle"
            onChange={(e) => setTitle(e.target.value)}
            placeholder="제목을 입력하세요..."
            required
            type="text"
            value={title}
          />
        </div>

        {/* Folder & Tags */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
          <div className="space-y-1.5">
            <label
              className="text-label-sm text-secondary font-semibold uppercase tracking-wider"
              htmlFor="noteFolder"
            >
              카테고리 / 폴더
            </label>
            <div className="relative">
              <select
                className="w-full appearance-none px-3.5 py-2 text-body-md text-on-surface bg-surface-container-low rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                id="noteFolder"
                onChange={(e) => setFolderId(e.target.value)}
                value={folderId}
              >
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
              <MaterialIcon
                className="absolute right-3 top-2.5 text-secondary pointer-events-none text-[18px]"
                name="expand_more"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              className="text-label-sm text-secondary font-semibold uppercase tracking-wider"
              htmlFor="noteTags"
            >
              태그
            </label>
            <div className="flex items-center px-3.5 py-2 bg-surface-container-low rounded-lg focus-within:ring-2 focus-within:ring-primary/20">
              <span className="text-primary font-bold mr-1 text-[13px]">#</span>
              <input
                className="w-full bg-transparent text-body-md text-on-surface placeholder:text-outline focus:outline-none"
                id="noteTags"
                onChange={(e) => setTags(e.target.value)}
                placeholder="태그 추가 (쉼표로 구분)"
                type="text"
                value={tags}
              />
            </div>
          </div>
        </div>

        {/* Markdown Editor */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              className="text-label-sm text-secondary font-semibold uppercase tracking-wider"
              htmlFor="noteContent"
            >
              내용
            </label>
            <span className="text-[11px] font-semibold text-secondary">
              마크다운 문법 지원
            </span>
          </div>
          <div className="relative rounded-lg bg-surface-container-low focus-within:ring-2 focus-within:ring-primary/20 overflow-hidden">
            <textarea
              className="w-full p-3.5 bg-transparent text-body-md text-on-surface placeholder:text-outline focus:outline-none resize-none leading-relaxed"
              id="noteContent"
              onChange={(e) => setContent(e.target.value)}
              placeholder="자유롭게 생각을 적거나 '/'를 눌러 템플릿을 불러오세요..."
              rows={6}
              value={content}
            />
            <div className="px-3 py-2 bg-surface-container/60 flex items-center justify-between text-secondary">
              <div className="flex items-center gap-2">
                <button
                  className="hover:text-on-surface p-1 rounded cursor-pointer"
                  onClick={() => insertSnippet("**굵게**")}
                  title="굵게"
                  type="button"
                >
                  <MaterialIcon className="text-[16px]" name="format_bold" />
                </button>
                <button
                  className="hover:text-on-surface p-1 rounded cursor-pointer"
                  onClick={() => insertSnippet("*기울임*")}
                  title="기울임"
                  type="button"
                >
                  <MaterialIcon className="text-[16px]" name="format_italic" />
                </button>
                <button
                  className="hover:text-on-surface p-1 rounded cursor-pointer"
                  onClick={() => insertSnippet("\n- 항목")}
                  title="목록"
                  type="button"
                >
                  <MaterialIcon
                    className="text-[16px]"
                    name="format_list_bulleted"
                  />
                </button>
                <button
                  className="hover:text-on-surface p-1 rounded cursor-pointer"
                  onClick={() => insertSnippet("\n- [ ] 할 일")}
                  title="체크리스트"
                  type="button"
                >
                  <MaterialIcon className="text-[16px]" name="check_box" />
                </button>
                <button
                  className="hover:text-on-surface p-1 rounded cursor-pointer"
                  onClick={() => insertSnippet("\n```\n코드\n```")}
                  title="코드 블록"
                  type="button"
                >
                  <MaterialIcon className="text-[16px]" name="code" />
                </button>
              </div>
              <span className="font-mono text-[11px] text-secondary">
                {content.length} 자
              </span>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
