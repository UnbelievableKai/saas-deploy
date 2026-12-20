import "server-only";
import { formatRelativeTimeKo } from "@/src/domain/entities/Dashboard";
import {
  extractExcerpt,
  type CreateNoteParams,
  type FolderCategoryKey,
  type FolderItem,
  type NoteItem,
  type NoteMutationResult,
  type NotesWorkspaceData,
  type UpdateNoteParams,
} from "@/src/domain/entities/Note";
import type { INoteRepository } from "@/src/domain/repositories/INoteRepository";
import { createClient } from "@/src/infrastructure/supabase/server";

const PREVIEW_WORKSPACE_DATA: NotesWorkspaceData = {
  isAuthenticated: false,
  workspaceId: null,
  folders: [
    { id: "f-work", name: "💼 업무 프로젝트 (Work Projects)", categoryKey: "work" },
    { id: "f-idea", name: "💡 아이디어 & 브레인스토밍", categoryKey: "idea" },
    { id: "f-personal", name: "👤 개인 아카이브 & 독서", categoryKey: "personal" },
    { id: "f-wiki", name: "📂 공통 리소스 & 위키", categoryKey: "wiki" },
  ],
  notes: [
    {
      id: "preview-note-1",
      workspaceId: "preview-ws",
      folderId: "f-work",
      categoryKey: "work",
      title: "2025 제품 로드맵 및 AI 도입 전략",
      content:
        "디지털 워크스페이스 시장에서의 경쟁력을 강화하기 위해 단순 텍스트 에디터를 넘어 지능형 지식 허브로 진화합니다. 본 문서는 AI 기반 인라인 어시스턴트 도입과 엔터프라이즈급 실시간 협업 기반을 마련하기 위한 마일스톤을 정의합니다.",
      excerpt:
        "Q4 핵심 목표 및 클라우드 AI 자동 요약 파이프라인 구축 안건, 협업 워크스페이스 실시간 동기화 아키텍처 점검.",
      tags: ["기획", "AI", "로드맵"],
      isStarred: true,
      authorName: "박준형 수석",
      createdAt: "2025-10-31T05:15:00Z",
      updatedAt: "2025-10-31T05:25:00Z",
      relativeUpdatedAt: "10분 전",
      aiSummary: {
        modelName: "GPT-4o Enterprise",
        summaryPoints: [
          "Q4 내 AI 자동 메모 분류 출시: 사용자 입력 시 실시간으로 관련 태그와 상위 폴더를 자동 제안.",
          "주간 활성 사용자(WAU) 30% 증대 목표: 템플릿 마켓플레이스 및 팀 위키 협업 기능 중심의 바이럴 루프 설계.",
          "협업 워크스페이스 베타 런칭: 동시 편집 충돌 방지 CRDT 엔진 도입 및 세부 권한 제어 적용.",
        ],
        extractedKeywords: ["기획", "AI", "로드맵"],
      },
    },
    {
      id: "preview-note-2",
      workspaceId: "preview-ws",
      folderId: "f-work",
      categoryKey: "work",
      title: "고객 인터뷰 피드백 정리",
      content:
        "초기 온보딩 단계에서 템플릿 탐색 편의성 증대 필요. 단축키 가이드 모달 팝업 추가 제안 및 피드백 정리.",
      excerpt:
        "초기 온보딩 단계에서 템플릿 탐색 편의성 증대 필요. 단축키 가이드 모달 팝업 추가 제안 및 피드백 정리.",
      tags: ["UX", "인터뷰"],
      isStarred: false,
      authorName: "이서연",
      createdAt: "2025-10-29T05:15:00Z",
      updatedAt: "2025-10-29T05:25:00Z",
      relativeUpdatedAt: "2일 전",
      aiSummary: null,
    },
    {
      id: "preview-note-3",
      workspaceId: "preview-ws",
      folderId: "f-work",
      categoryKey: "work",
      title: "주간 디자인 시스템 회의록",
      content:
        "토큰 컬러 시스템 개편 및 다크모드 대응 건. 테마 변수 매핑 테이블 규격화 및 피그마 라이브러리 싱크.",
      excerpt:
        "토큰 컬러 시스템 개편 및 다크모드 대응 건. 테마 변수 매핑 테이블 규격화 및 피그마 라이브러리 싱크.",
      tags: ["디자인"],
      isStarred: false,
      authorName: "김민수",
      createdAt: "2025-10-27T05:15:00Z",
      updatedAt: "2025-10-27T05:25:00Z",
      relativeUpdatedAt: "4일 전",
      aiSummary: null,
    },
    {
      id: "preview-note-4",
      workspaceId: "preview-ws",
      folderId: "f-idea",
      categoryKey: "idea",
      title: "클라우드 인프라 비용 절감 아이디어",
      content:
        "AWS S3 수명주기 규칙 설정 및 캐싱 최적화 방안. 콜드 스토리지 이전 및 쿼리 캐시 활용율 40% 목표.",
      excerpt:
        "AWS S3 수명주기 규칙 설정 및 캐싱 최적화 방안. 콜드 스토리지 이전 및 쿼리 캐시 활용율 40% 목표.",
      tags: ["인프라"],
      isStarred: false,
      authorName: "홍길동",
      createdAt: "2025-10-25T05:15:00Z",
      updatedAt: "2025-10-25T05:25:00Z",
      relativeUpdatedAt: "6일 전",
      aiSummary: null,
    },
    {
      id: "preview-note-5",
      workspaceId: "preview-ws",
      folderId: "f-personal",
      categoryKey: "personal",
      title: "Q4 신규 입사자 온보딩 체크리스트",
      content:
        "개발 환경 셋업, 깃허브 권한 부여, 멘토링 매칭 및 사내 위키 필수 가이드 문서 링크 집합.",
      excerpt:
        "개발 환경 셋업, 깃허브 권한 부여, 멘토링 매칭 및 사내 위키 필수 가이드 문서 링크 집합.",
      tags: ["피플팀"],
      isStarred: false,
      authorName: "홍길동",
      createdAt: "2025-10-20T05:15:00Z",
      updatedAt: "2025-10-20T05:25:00Z",
      relativeUpdatedAt: "10.20",
      aiSummary: null,
    },
  ],
};

export class SupabaseNoteRepository implements INoteRepository {
  async getWorkspaceNotes(): Promise<NotesWorkspaceData> {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return PREVIEW_WORKSPACE_DATA;
    }

    const { data: membership } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();

    const workspaceId = membership?.workspace_id ?? null;
    if (!workspaceId) {
      return {
        isAuthenticated: true,
        workspaceId: null,
        folders: [],
        notes: [],
      };
    }

    const [foldersRes, notesRes] = await Promise.all([
      supabase
        .from("folders")
        .select("id, name, category_key")
        .eq("workspace_id", workspaceId)
        .order("sort_order", { ascending: true }),
      supabase
        .from("notes")
        .select(
          `
          id, workspace_id, folder_id, title, content, excerpt, is_starred, created_at, updated_at,
          users!notes_author_id_fkey(full_name),
          folders(category_key),
          note_tags(tags(name)),
          note_ai_summaries(model_name, summary_points, extracted_keywords, created_at)
        `
        )
        .eq("workspace_id", workspaceId)
        .is("deleted_at", null)
        .order("updated_at", { ascending: false }),
    ]);

    const folders: FolderItem[] = (foldersRes.data ?? []).map((f) => ({
      id: f.id,
      name: f.name,
      categoryKey: f.category_key as FolderCategoryKey,
    }));

    const notes: NoteItem[] = (notesRes.data ?? []).map((row) => {
      const author = row.users as { full_name: string | null } | null;
      const folder = row.folders as { category_key: string } | null;
      const rawTags =
        (row.note_tags as Array<{ tags: { name: string } | null }> | null) ??
        [];
      const summaries =
        (row.note_ai_summaries as Array<{
          model_name: string;
          summary_points: unknown;
          extracted_keywords: string[];
          created_at: string;
        }> | null) ?? [];
      const latestSummary = summaries[0] ?? null;

      return {
        id: row.id,
        workspaceId: row.workspace_id,
        folderId: row.folder_id,
        categoryKey: (folder?.category_key as FolderCategoryKey) ?? "work",
        title: row.title,
        content: row.content,
        excerpt: row.excerpt ?? extractExcerpt(row.content || row.title),
        tags: rawTags
          .map((item) => item.tags?.name)
          .filter((name): name is string => Boolean(name)),
        isStarred: row.is_starred,
        authorName: author?.full_name ?? "사용자",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        relativeUpdatedAt: formatRelativeTimeKo(row.updated_at),
        aiSummary: latestSummary
          ? {
              modelName: latestSummary.model_name,
              summaryPoints: Array.isArray(latestSummary.summary_points)
                ? latestSummary.summary_points.map(String)
                : [],
              extractedKeywords: latestSummary.extracted_keywords ?? [],
            }
          : null,
      };
    });

    return {
      isAuthenticated: true,
      workspaceId,
      folders,
      notes,
    };
  }

  async createNote(params: CreateNoteParams): Promise<NoteMutationResult> {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        error: "노트를 저장하려면 먼저 로그인해주세요.",
      };
    }

    const { data: membership } = await supabase
      .from("workspace_members")
      .select("workspace_id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();

    if (!membership?.workspace_id) {
      return { success: false, error: "활성 워크스페이스를 찾을 수 없습니다." };
    }

    const { data: createdNote, error } = await supabase
      .from("notes")
      .insert({
        workspace_id: membership.workspace_id,
        folder_id: params.folderId || null,
        author_id: user.id,
        last_edited_by: user.id,
        title: params.title,
        content: params.content,
        excerpt: params.excerpt,
        byte_size: new TextEncoder().encode(params.content).length,
      })
      .select("id")
      .single();

    if (error || !createdNote) {
      return {
        success: false,
        error: error?.message ?? "노트 생성 중 오류가 발생했습니다.",
      };
    }

    for (const tagName of params.tags) {
      const { data: tagRow } = await supabase
        .from("tags")
        .upsert(
          {
            workspace_id: membership.workspace_id,
            created_by: user.id,
            name: tagName,
          },
          { onConflict: "workspace_id,name" }
        )
        .select("id")
        .single();

      if (tagRow?.id) {
        await supabase
          .from("note_tags")
          .insert({ note_id: createdNote.id, tag_id: tagRow.id });
      }
    }

    await supabase.from("activity_logs").insert({
      workspace_id: membership.workspace_id,
      user_id: user.id,
      event_type: "note",
      badge_label: "새 노트",
      title: `"${params.title}" 노트 작성 완료`,
      description: params.excerpt,
      target_type: "note",
      target_id: createdNote.id,
    });

    return { success: true, noteId: createdNote.id };
  }

  async updateNote(params: UpdateNoteParams): Promise<NoteMutationResult> {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        error: "노트를 수정하려면 먼저 로그인해주세요.",
      };
    }

    const { data: updatedNote, error } = await supabase
      .from("notes")
      .update({
        title: params.title,
        content: params.content,
        excerpt: params.excerpt,
        byte_size: new TextEncoder().encode(params.content).length,
        last_edited_by: user.id,
      })
      .eq("id", params.noteId)
      .select("id, workspace_id")
      .single();

    if (error || !updatedNote) {
      return {
        success: false,
        error: error?.message ?? "노트 수정 중 오류가 발생했습니다.",
      };
    }

    await supabase.from("note_tags").delete().eq("note_id", params.noteId);

    for (const tagName of params.tags) {
      const { data: tagRow } = await supabase
        .from("tags")
        .upsert(
          {
            workspace_id: updatedNote.workspace_id,
            created_by: user.id,
            name: tagName,
          },
          { onConflict: "workspace_id,name" }
        )
        .select("id")
        .single();

      if (tagRow?.id) {
        await supabase
          .from("note_tags")
          .insert({ note_id: params.noteId, tag_id: tagRow.id });
      }
    }

    await supabase.from("activity_logs").insert({
      workspace_id: updatedNote.workspace_id,
      user_id: user.id,
      event_type: "note",
      badge_label: "노트 수정",
      title: `"${params.title}" 노트 수정 완료`,
      description: params.excerpt,
      target_type: "note",
      target_id: params.noteId,
    });

    return { success: true, noteId: params.noteId };
  }

  async toggleStar(
    noteId: string,
    isStarred: boolean
  ): Promise<NoteMutationResult> {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "로그인이 필요합니다." };
    }

    const { error } = await supabase
      .from("notes")
      .update({ is_starred: isStarred, last_edited_by: user.id })
      .eq("id", noteId);

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, noteId };
  }

  async deleteNote(noteId: string): Promise<NoteMutationResult> {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "로그인이 필요합니다." };
    }

    const { error } = await supabase
      .from("notes")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", noteId);

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, noteId };
  }

  async generateAiSummary(
    noteId: string,
    title: string,
    content: string
  ): Promise<NoteMutationResult> {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const excerpt = extractExcerpt(content || title, 70);
    const summary = {
      modelName: "CloudNote AI v3.4",
      summaryPoints: [
        `핵심 주제: "${title}" 문서의 주요 맥락 정리 완료.`,
        `요약 내용: ${excerpt}`,
        "후속 액션: 관련 태그 자동 분류 및 지식 그래프 인덱싱 준비 완료.",
      ],
      extractedKeywords: ["AI요약", "클라우드노트"],
    };

    if (!user) {
      return { success: true, noteId, summary };
    }

    await supabase.from("note_ai_summaries").insert({
      note_id: noteId,
      requested_by: user.id,
      model_name: summary.modelName,
      summary_points: summary.summaryPoints,
      extracted_keywords: summary.extractedKeywords,
    });

    return { success: true, noteId, summary };
  }
}
