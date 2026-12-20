import Image from "next/image";

const REVIEWER_AVATAR_URL =
  "https://lh3.googleusercontent.com/aida/ALJJyrA0hSvcSxhumbYMXfOEKbu1zUzdyEewsdmNr5G4BM4EcUcwFn76Kj4rhIaCIvgb0VXyncDenLBG15_TGrtmoSQftYZ5yGtZeNPNKWVgokHFBtvj136F7vYgXU7tsn0UZvZZW4mTM7DAg7illhQW21VxNqVFZWXq_Sh0wyaewcjS0GGBg8QhKJD1o6rF3_Vkp8xi9gbzYXcBmFY9-cKIUAnLs1F4rvWC6dPFQjBTfF01kMKL3Q";

const FEATURE_CARDS = [
  {
    icon: "devices",
    title: "실시간 멀티 동기화",
    description: "모바일·데스크톱 무손실 반영",
  },
  {
    icon: "neurology",
    title: "AI 자동 태깅 & 요약",
    description: "문맥 분석 핵심 아카이빙",
  },
  {
    icon: "lock",
    title: "암호화 클라우드",
    description: "엔터프라이즈 보안 아키텍처",
  },
] as const;

export function AuthBrandPanel() {
  return (
    <section className="lg:w-1/2 w-full bg-primary relative flex flex-col justify-between p-8 sm:p-12 lg:p-16 text-on-primary overflow-hidden">
      {/* Ambient decorative gradient glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-primary-container blur-3xl opacity-40 pointer-events-none" />
      <div className="absolute bottom-10 right-0 w-80 h-80 rounded-full bg-tertiary-container blur-2xl opacity-30 pointer-events-none" />

      {/* Top Brand Header */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-container-lowest flex items-center justify-center shadow-md">
            <span className="material-symbols-outlined text-primary text-[24px]">
              cloud_sync
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-headline-sm tracking-tight font-bold text-surface-container-lowest">
              CloudNote
            </span>
            <span className="text-label-sm text-primary-fixed opacity-90 tracking-wide uppercase">
              Workspace Intelligence
            </span>
          </div>
        </div>
        <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
          <span className="text-label-sm text-surface-container-lowest font-medium">
            v3.4 Production Ready
          </span>
        </div>
      </div>

      {/* Mid Hero Content & Core Value Badges */}
      <div className="relative z-10 my-10 lg:my-auto max-w-xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm mb-6 text-on-primary">
          <span className="material-symbols-outlined text-sm">verified</span>
          <span className="text-label-md font-semibold tracking-normal">
            100,000+ 활성 지식 노동자의 선택
          </span>
        </div>

        <h1 className="text-headline-xl sm:text-[40px] sm:leading-[48px] text-surface-container-lowest font-bold mb-4 tracking-tight">
          생각을 정리하는
          <br />
          가장 빠르고 명확한 방법
        </h1>

        <p className="text-body-lg text-primary-fixed mb-8 leading-relaxed opacity-95">
          10만 명의 사용자가 선택한 지능형 클라우드 워크스페이스에서 아이디어와
          회의록, 아카이빙을 한 번에 정리하세요.
        </p>

        {/* Feature Points Bento Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10">
          {FEATURE_CARDS.map((feature) => (
            <div
              key={feature.title}
              className="bg-white/10 hover:bg-white/15 transition-colors p-4 rounded-xl backdrop-blur-md flex flex-col justify-between"
            >
              <div className="w-8 h-8 rounded-lg bg-surface-container-lowest/15 flex items-center justify-center mb-3">
                <span className="material-symbols-outlined text-surface-container-lowest text-lg">
                  {feature.icon}
                </span>
              </div>
              <div>
                <div className="text-[15px] font-semibold text-surface-container-lowest mb-1">
                  {feature.title}
                </div>
                <div className="text-body-sm text-primary-fixed opacity-80">
                  {feature.description}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Inline Data Visual Graphic: Realtime Sync Spark */}
        <div className="bg-black/15 p-4 rounded-xl backdrop-blur-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <div className="flex flex-col">
              <span className="text-label-sm text-surface-container-lowest font-medium">
                Seoul-Cluster-01 Status
              </span>
              <span className="font-mono text-code-md text-primary-fixed text-xs">
                Latency: 14ms • 99.99% Uptime
              </span>
            </div>
          </div>
          <svg
            aria-hidden="true"
            className="w-24 h-6 text-emerald-300"
            fill="none"
            viewBox="0 0 100 24"
          >
            <path
              d="M0 16 L15 14 L30 18 L45 8 L60 12 L75 5 L90 10 L100 4"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
            />
          </svg>
        </div>
      </div>

      {/* Bottom Verified Review Card */}
      <div className="relative z-10 bg-white/10 backdrop-blur-md p-5 rounded-2xl">
        <div className="flex items-start gap-4">
          <Image
            alt="이수진 프로필 사진"
            className="w-12 h-12 rounded-full object-cover shrink-0"
            height={48}
            src={REVIEWER_AVATAR_URL}
            width={48}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1 text-amber-300 mb-1">
              {Array.from({ length: 5 }).map((_, index) => (
                <span
                  key={index}
                  className="material-symbols-outlined material-symbols-filled text-sm"
                >
                  star
                </span>
              ))}
            </div>
            <p className="text-body-md text-surface-container-lowest font-medium leading-snug line-clamp-2">
              “CloudNote 덕분에 회의록과 아이디어 정리가 3배 빨라졌습니다. 팀
              전체의 동기화 병목이 사라졌어요.”
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-label-md font-semibold text-surface-container-lowest">
                이수진
              </span>
              <span className="text-primary-fixed opacity-70 text-xs">•</span>
              <span className="text-label-sm text-primary-fixed">
                FinTech Group Product Lead
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
