import { describe, expect, it } from "vitest";
import {
  extractExcerpt,
  filterNotes,
  parseTagInput,
  type NoteItem,
} from "./Note";

const NOTES: NoteItem[] = [
  {
    id: "n1",
    workspaceId: "w1",
    folderId: "f1",
    categoryKey: "work",
    title: "2025 제품 로드맵 및 AI 도입 전략",
    content: "Q4 핵심 목표 및 클라우드 AI 자동 요약 파이프라인 구축 안건",
    excerpt: "Q4 핵심 목표 및 클라우드 AI 자동 요약 파이프라인 구축 안건",
    tags: ["기획", "AI"],
    isStarred: true,
    authorName: "박준형 수석",
    createdAt: "2025-10-31T05:15:00Z",
    updatedAt: "2025-10-31T05:25:00Z",
    relativeUpdatedAt: "10분 전",
    aiSummary: null,
  },
  {
    id: "n2",
    workspaceId: "w1",
    folderId: "f2",
    categoryKey: "idea",
    title: "클라우드 인프라 비용 절감 아이디어",
    content: "AWS S3 수명주기 규칙 설정",
    excerpt: "AWS S3 수명주기 규칙 설정",
    tags: ["인프라"],
    isStarred: false,
    authorName: "김민수",
    createdAt: "2025-10-25T05:15:00Z",
    updatedAt: "2025-10-25T05:25:00Z",
    relativeUpdatedAt: "6일 전",
    aiSummary: null,
  },
];

describe("Note domain helpers", () => {
  it("filters notes by category and search query (title, content, or tag)", () => {
    expect(filterNotes(NOTES, "all", "")).toHaveLength(2);
    expect(filterNotes(NOTES, "work", "")).toHaveLength(1);
    expect(filterNotes(NOTES, "all", "인프라")).toHaveLength(1);
    expect(filterNotes(NOTES, "all", "AI")).toHaveLength(1);
  });

  it("extracts clean excerpt from markdown text", () => {
    expect(extractExcerpt("# 제목\n**굵은** 본문 내용입니다.", 20)).toBe(
      "제목 굵은 본문 내용입니다."
    );
  });

  it("parses comma-separated tags and removes leading # and duplicates", () => {
    expect(parseTagInput("#기획, AI, 기획,  로드맵 ")).toEqual([
      "기획",
      "AI",
      "로드맵",
    ]);
  });
});
