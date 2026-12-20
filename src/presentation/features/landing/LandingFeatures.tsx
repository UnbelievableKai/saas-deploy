const FEATURES = [
  {
    icon: "smart_toy",
    title: "실시간 AI 자동 정리",
    description:
      "긴 회의록과 파편화된 메모에서 액션 아이템, 마감일, 핵심 키워드를 자동으로 추출하여 일목요연하게 구조화합니다.",
  },
  {
    icon: "all_inclusive",
    title: "무제한 양방향 링크",
    description:
      "문서 간 자연스러운 참조 네트워크를 형성하여 분절된 생각들을 하나의 유기적인 지식 그래프와 마인드맵으로 시각화합니다.",
  },
  {
    icon: "lock_clock",
    title: "엔터프라이즈급 보안 동기화",
    description:
      "종단간 암호화(E2EE)와 99.99% 가용성 클라우드 인프라를 바탕으로 모바일, 태블릿, 데스크톱 어디서든 실시간 동기화를 보장합니다.",
  },
] as const;

export function LandingFeatures() {
  return (
    <section className="w-full py-20 bg-surface-container-lowest" id="features">
      <div className="max-w-7xl mx-auto px-margin-desktop">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-label-sm text-primary uppercase tracking-wider font-bold">
            Why CloudNote
          </span>
          <h2 className="text-headline-lg text-on-surface mt-2 font-bold">
            노트 작성을 넘어, 생각의 연결을 완성합니다
          </h2>
          <p className="text-body-md text-on-surface-variant mt-3">
            기록하는 순간 AI가 분류하고 구조화하여 당신만의 지식 라이브러리를
            구축합니다.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="p-6 rounded-xl bg-surface-container-low hover:bg-surface-container transition-all group"
            >
              <div className="w-12 h-12 rounded-lg bg-primary-container text-on-primary flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-[26px]">
                  {feature.icon}
                </span>
              </div>
              <h3 className="text-headline-sm text-on-surface font-semibold mb-2">
                {feature.title}
              </h3>
              <p className="text-body-md text-on-surface-variant leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
