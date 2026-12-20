import Image from "next/image";
import Link from "next/link";
import { DemoModalButton } from "./DemoModalButton";

const SOCIAL_AVATARS = [
  "https://lh3.googleusercontent.com/aida/ALJJyrDhr1He3_TuQOaPUH24YFg88b9HFVnI57sWKph6m-nzG17xbH7WVBgI5eQG26IFWZk5BlBgey_A_EtdefdgnLGbYiP-wzIYmk6eAlYE8jMC35cdnuyDO1TKIMeRwHIsx04crT7A9Ordx8UWsY17_MyEPGuB4ogADQz2yEHFN3DuG1iw1zYMEIYqFYypGujM-TW-9PYyyP4dsWk2XOLPRXfykfJng0QXfLmXgbqSoKGHnac-wg",
  "https://lh3.googleusercontent.com/aida/ALJJyrDOp4Nq_NsrIBprdv0h2vjmnBpCZBsXsTAOt0nni5vyShTyEAwD-v_z441a7kSyagQb8tlzM0-ZaZx23BHglhr-TR1klT5INP2pFy3QN0-mGX5mg-QKuQjRmfTClEbwPUWT-Qvy4Z1unSa5GmKZus8TKZ--8-IU04uYXkvZaURDEwn6uxB_i07w6kbRM5jhRhcnXXaktT6T6XLLhijFA7Dj4EzSieqXFruHHQKnRDyC8aG6Fg",
  "https://lh3.googleusercontent.com/aida/ALJJyrDYTUmzmhEnwx676UwDjMQQ4Ss57zCOoVjIm21D6Zup0oPu6KzKmptHxCQdaM-tHSKgyl-W792_5b81HA5GU1GPlfowHN2TSP7DXhD2gwObdBqeVEd85deeqxsl5zY4zwOpslCdzljV7vec_uX37intBYRZyUNZwyr2pNt0gIN9iNyUk0J6BOGELvTJyxioGZL2XMoOacDzLXX0ZlEyNgDDeQrj38rUSS00HPN3nZsOHuOd",
];

export function LandingHero() {
  return (
    <section className="relative w-full pt-12 pb-24 overflow-hidden bg-gradient-to-b from-surface via-surface-container-low to-surface">
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-r from-primary/10 via-tertiary-fixed-dim/20 to-secondary-container/30 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-margin-desktop flex flex-col items-center text-center">
        {/* Top Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container-high text-primary text-label-sm mb-6 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span>CloudNote v3.4 정식 업데이트 — 맞춤형 한국어 AI 엔진 탑재</span>
          <span className="material-symbols-outlined text-[14px]">
            chevron_right
          </span>
        </div>

        {/* Main Headline */}
        <h1 className="text-headline-xl text-on-surface tracking-tight max-w-4xl font-extrabold sm:text-[48px] sm:leading-[58px]">
          당신의 아이디어를{" "}
          <span className="bg-gradient-to-r from-primary to-tertiary-container bg-clip-text text-transparent">
            클라우드에!!!
          </span>
        </h1>

        {/* Subcopy */}
        <p className="mt-6 text-body-lg text-on-surface-variant max-w-2xl leading-relaxed">
          어디서든 메모하고, AI가 정리해드립니다. 복잡한 생각과 업무 노트를
          CloudNote로 한곳에 스마트하게 모아보세요.
        </p>

        {/* CTA Action Group */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-space-md">
          <Link
            className="h-11 px-6 rounded-lg bg-primary-container text-on-primary text-label-md flex items-center gap-2 shadow-md hover:bg-primary transition-all active:scale-95 group"
            href="/auth?mode=register"
          >
            <span>무료로 시작하기</span>
            <span className="material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-1">
              arrow_forward
            </span>
          </Link>
          <DemoModalButton />
        </div>

        {/* Social Proof Counter */}
        <div
          className="mt-10 flex items-center gap-4 py-2 px-4 rounded-full bg-surface-container-lowest/80 shadow-sm backdrop-blur-sm"
          id="social-proof"
        >
          <div className="flex -space-x-2 overflow-hidden">
            {SOCIAL_AVATARS.map((url, idx) => (
              <Image
                key={idx}
                alt={`사용자 ${idx + 1}`}
                className="inline-block h-8 w-8 rounded-full ring-2 ring-surface-container-lowest object-cover"
                height={32}
                src={url}
                width={32}
              />
            ))}
          </div>
          <div className="text-left text-body-sm text-on-surface">
            <span className="font-semibold text-primary">100,000+ 명</span>{" "}
            이상의 기획자, 개발자, 연구자가 매일 사용 중
          </div>
        </div>

        {/* Realistic CloudNote App Preview Mockup */}
        <div className="mt-14 w-full max-w-5xl rounded-xl bg-surface-container-lowest shadow-2xl p-4 sm:p-6 text-left relative">
          <div className="absolute -top-3 right-8 bg-surface-container-highest text-primary px-3 py-1 rounded-full text-label-sm shadow-sm flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px]">
              cloud_sync
            </span>
            실시간 클라우드 동기화 완료
          </div>

          {/* Window Controls */}
          <div className="flex items-center justify-between pb-4 mb-4 bg-surface-container-low px-4 py-2.5 rounded-lg">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-3 h-3 rounded-full bg-error/70 inline-block shrink-0" />
              <span className="w-3 h-3 rounded-full bg-secondary-fixed inline-block shrink-0" />
              <span className="w-3 h-3 rounded-full bg-tertiary-fixed inline-block shrink-0" />
              <span className="ml-3 font-mono text-code-md text-on-surface-variant flex items-center gap-1 truncate">
                <span className="material-symbols-outlined text-[16px] text-primary">
                  folder_open
                </span>
                /Workspace/2025_Q1_제품로드맵_전략회의.note
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <span className="bg-surface-container text-on-surface-variant text-label-sm px-2.5 py-1 rounded-md flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px] text-primary">
                  sync
                </span>
                자동저장 2초 전
              </span>
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                fullscreen
              </span>
            </div>
          </div>

          {/* 3-Column Mockup Pane Split */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-2">
            {/* Left Mini Index Tree */}
            <div className="hidden md:flex md:col-span-3 flex-col gap-2 p-3 bg-surface-container-low rounded-lg text-body-sm">
              <div className="text-label-md text-on-surface font-semibold mb-1 flex items-center justify-between">
                <span>내 노트북</span>
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                  add
                </span>
              </div>
              <div className="flex items-center gap-2 p-1.5 rounded bg-surface-container-high text-primary font-medium">
                <span className="material-symbols-outlined text-[16px]">
                  description
                </span>
                <span className="truncate">Q1 제품 로드맵</span>
              </div>
              <div className="flex items-center gap-2 p-1.5 rounded text-on-surface-variant">
                <span className="material-symbols-outlined text-[16px]">
                  account_tree
                </span>
                <span className="truncate">AI 기능 인터페이스 정의서</span>
              </div>
              <div className="flex items-center gap-2 p-1.5 rounded text-on-surface-variant">
                <span className="material-symbols-outlined text-[16px]">
                  sticky_note_2
                </span>
                <span className="truncate">스프린트 24 회고 노트</span>
              </div>
              <div className="flex items-center gap-2 p-1.5 rounded text-on-surface-variant">
                <span className="material-symbols-outlined text-[16px]">
                  link
                </span>
                <span className="truncate">양방향 레퍼런스 인덱스</span>
              </div>

              <div className="mt-auto p-2.5 bg-surface-container-lowest rounded-lg shadow-sm">
                <div className="flex items-center justify-between text-label-sm text-on-surface-variant">
                  <span>주간 동기화 활동</span>
                  <span className="text-primary font-bold">+28%</span>
                </div>
                <div className="mt-2 h-8 w-full flex items-end gap-1">
                  <div className="bg-secondary-container h-3 rounded-t-sm flex-1" />
                  <div className="bg-secondary-container h-5 rounded-t-sm flex-1" />
                  <div className="bg-secondary-container h-4 rounded-t-sm flex-1" />
                  <div className="bg-secondary-container h-6 rounded-t-sm flex-1" />
                  <div className="bg-primary-container h-8 rounded-t-sm flex-1" />
                  <div className="bg-primary-container h-7 rounded-t-sm flex-1" />
                  <div className="bg-primary h-8 rounded-t-sm flex-1" />
                </div>
              </div>
            </div>

            {/* Center Document Column */}
            <div className="md:col-span-6 flex flex-col space-y-4">
              <div className="flex items-center gap-2">
                <span className="bg-surface-container-high text-primary px-2.5 py-0.5 rounded text-label-sm font-semibold">
                  전략 기획
                </span>
                <span className="text-on-surface-variant text-body-sm">
                  • 최종 수정: 오늘 14:23
                </span>
              </div>
              <h2 className="text-headline-md text-on-surface font-bold">
                2025 상반기 AI 기반 업무 노트 통합 계획
              </h2>
              <p className="text-body-md text-on-surface-variant leading-relaxed">
                사용자가 회의 중 음성이나 텍스트로 남긴 비구조화 메모를{" "}
                <strong className="text-on-surface">
                  클라우드 동기화 엔진
                </strong>
                이 자동으로 감지하여 핵심 액션 아이템을 추출합니다.
              </p>
              <div className="p-3 bg-surface-container-low rounded-lg flex items-center justify-between">
                <div className="flex items-center gap-2 text-primary text-body-sm">
                  <span className="material-symbols-outlined text-[18px]">
                    hub
                  </span>
                  <span>
                    연결된 문서:{" "}
                    <strong>[[2025_디자인시스템_토큰정의서]]</strong>
                  </span>
                </div>
                <span className="text-label-sm text-on-surface-variant bg-surface-container-lowest px-2 py-0.5 rounded">
                  3개 참조
                </span>
              </div>
              <div className="p-4 bg-surface-container-lowest rounded-lg shadow-sm border border-outline-variant/20">
                <h3 className="text-label-md text-on-surface font-bold mb-2 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-primary text-[18px]">
                    check_circle
                  </span>
                  금주 추진 과제
                </h3>
                <ul className="space-y-1.5 text-body-sm text-on-surface-variant">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full" />
                    대용량 문서 Markdown &amp; PDF 내보내기 성능 검증
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full" />
                    웹소켓 기반 멀티커서 협업 지연율 20ms 미만 유지
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full" />
                    스마트 마인드맵 렌더러 전환 테스트
                  </li>
                </ul>
              </div>
            </div>

            {/* Right AI Assistant Inspector Pane */}
            <div className="md:col-span-3 bg-surface-container-low p-3.5 rounded-lg flex flex-col gap-3 text-body-sm">
              <div className="flex items-center justify-between pb-2">
                <span className="text-label-md text-on-surface font-bold flex items-center gap-1">
                  <span className="material-symbols-outlined text-primary text-[18px]">
                    psychology
                  </span>
                  AI 요약 분석기
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-primary text-on-primary font-semibold">
                  실시간
                </span>
              </div>
              <div className="p-2.5 bg-surface-container-lowest rounded-lg shadow-sm space-y-1.5">
                <div className="text-label-sm text-primary font-semibold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">
                    bolt
                  </span>
                  3줄 핵심 요약
                </div>
                <p className="text-[12px] leading-tight text-on-surface-variant">
                  1. 2025 상반기 신규 AI 추출 엔진 전면 적용.
                  <br />
                  2. 문서 간 양방향 링크 자동 추천으로 지식 그래프 완성.
                  <br />
                  3. 전사 팀 협업 지연시간 20ms 미만 최적화 목표.
                </p>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-on-surface-variant mb-1.5">
                  추출된 핵심 키워드
                </div>
                <div className="flex flex-wrap gap-1">
                  <span className="bg-surface-container-high text-primary px-2 py-0.5 rounded-full text-[11px] font-medium">
                    #동기화엔진
                  </span>
                  <span className="bg-surface-container-high text-primary px-2 py-0.5 rounded-full text-[11px] font-medium">
                    #지식그래프
                  </span>
                  <span className="bg-surface-container-high text-primary px-2 py-0.5 rounded-full text-[11px] font-medium">
                    #클라우드보안
                  </span>
                </div>
              </div>
              <Link
                className="mt-auto w-full py-2 bg-primary-container text-on-primary rounded text-label-sm flex items-center justify-center gap-1 shadow-sm hover:bg-primary transition-colors"
                href="/notes"
              >
                <span className="material-symbols-outlined text-[16px]">
                  magic_button
                </span>
                <span>마인드맵으로 변환</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
