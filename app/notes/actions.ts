"use server";

import { revalidatePath } from "next/cache";
import { CheckPaidAccessUseCase } from "@/src/application/usecases/auth/CheckPaidAccessUseCase";
import { NoteUseCases } from "@/src/application/usecases/notes/NoteUseCases";
import type {
  NoteMutationResult,
  UpdateNoteInput,
} from "@/src/domain/entities/Note";
import { SupabaseAccessRepository } from "@/src/infrastructure/repositories/SupabaseAccessRepository";
import { SupabaseNoteRepository } from "@/src/infrastructure/repositories/SupabaseNoteRepository";

function createNoteUseCases() {
  return new NoteUseCases(new SupabaseNoteRepository());
}

async function ensurePaidNoteAccess(): Promise<NoteMutationResult | null> {
  const decision = await new CheckPaidAccessUseCase(
    new SupabaseAccessRepository()
  ).execute();

  if (decision.allowed) {
    return null;
  }

  if (decision.reason === "unauthenticated") {
    return {
      success: false,
      error: "로그인이 필요합니다.",
    };
  }

  return {
    success: false,
    error: "유료 구독 결제 완료 후 노트를 생성·수정·삭제할 수 있습니다.",
  };
}

export async function createNoteAction(
  formData: FormData
): Promise<NoteMutationResult> {
  const denied = await ensurePaidNoteAccess();
  if (denied) return denied;

  const title = String(formData.get("title") ?? "");
  const content = String(formData.get("content") ?? "");
  const folderId = String(formData.get("folderId") ?? "") || null;
  const rawTags = String(formData.get("tags") ?? "");

  const useCases = createNoteUseCases();
  const result = await useCases.createNote({
    title,
    content,
    folderId,
    rawTags,
  });

  if (result.success) {
    revalidatePath("/notes");
    revalidatePath("/dashboard");
  }

  return result;
}

export async function updateNoteAction(
  input: UpdateNoteInput
): Promise<NoteMutationResult> {
  const denied = await ensurePaidNoteAccess();
  if (denied) return denied;

  const useCases = createNoteUseCases();
  const result = await useCases.updateNote(input);

  if (result.success) {
    revalidatePath("/notes");
    revalidatePath("/dashboard");
  }

  return result;
}

export async function toggleStarAction(
  noteId: string,
  isStarred: boolean
): Promise<NoteMutationResult> {
  const denied = await ensurePaidNoteAccess();
  if (denied) return denied;

  const useCases = createNoteUseCases();
  const result = await useCases.toggleStar(noteId, isStarred);
  if (result.success) {
    revalidatePath("/notes");
  }
  return result;
}

export async function deleteNoteAction(
  noteId: string
): Promise<NoteMutationResult> {
  const denied = await ensurePaidNoteAccess();
  if (denied) return denied;

  const useCases = createNoteUseCases();
  const result = await useCases.deleteNote(noteId);
  if (result.success) {
    revalidatePath("/notes");
    revalidatePath("/dashboard");
  }
  return result;
}

export async function generateAiSummaryAction(
  noteId: string,
  title: string,
  content: string
): Promise<NoteMutationResult> {
  const denied = await ensurePaidNoteAccess();
  if (denied) return denied;

  const useCases = createNoteUseCases();
  const result = await useCases.generateAiSummary(noteId, title, content);
  if (result.success) {
    revalidatePath("/notes");
  }
  return result;
}
