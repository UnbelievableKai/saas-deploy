import type { Metadata } from "next";
import { Suspense } from "react";
import { NoteUseCases } from "@/src/application/usecases/notes/NoteUseCases";
import { SupabaseNoteRepository } from "@/src/infrastructure/repositories/SupabaseNoteRepository";
import { NotesWorkspace } from "@/src/presentation/features/notes/NotesWorkspace";

export const metadata: Metadata = {
  title: "내 노트 워크스페이스 — CloudNote",
  description:
    "CloudNote에서 마크다운 노트를 작성하고 실시간 AI 요약과 양방향 링크로 지식을 정리하세요.",
};

interface NotesPageProps {
  searchParams: Promise<{ new?: string }>;
}

async function NotesWorkspaceContainer({ searchParams }: NotesPageProps) {
  const [data, params] = await Promise.all([
    new NoteUseCases(new SupabaseNoteRepository()).getWorkspaceNotes(),
    searchParams,
  ]);

  return (
    <NotesWorkspace
      initialData={data}
      initialOpenNewModal={params.new === "1"}
    />
  );
}

function NotesFallback() {
  return (
    <div className="p-margin-desktop h-[calc(100vh-4rem)] grid grid-cols-12 gap-gutter-desktop animate-pulse">
      <div className="col-span-12 lg:col-span-4 rounded-xl bg-surface-container-lowest shadow-sm" />
      <div className="col-span-12 lg:col-span-8 rounded-xl bg-surface-container-lowest shadow-sm" />
    </div>
  );
}

export default function NotesPage({ searchParams }: NotesPageProps) {
  return (
    <Suspense fallback={<NotesFallback />}>
      <NotesWorkspaceContainer searchParams={searchParams} />
    </Suspense>
  );
}
