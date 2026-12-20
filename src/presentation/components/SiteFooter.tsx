import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="w-full bg-surface-container-lowest py-16 border-t border-outline-variant/20">
      <div className="max-w-7xl mx-auto px-margin-desktop">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 pb-12 border-b border-outline-variant/20">
          {/* Brand Info Col */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[28px]">
                cloud
              </span>
              <span className="text-headline-md text-on-surface font-bold tracking-tight">
                CloudNote
              </span>
            </div>
            <p className="text-body-md text-on-surface-variant max-w-sm leading-relaxed">
              생각과 문서를 스마트하게 연결하는 차세대 클라우드 노트 플랫폼.
              어디서나 기록하고, AI와 함께 지식의 가치를 배가하세요.
            </p>
            <div className="flex items-center gap-3 pt-2 text-on-surface-variant">
              <Link
                aria-label="Workspace"
                className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center hover:text-primary transition-colors"
                href="/notes"
              >
                <span className="material-symbols-outlined text-[18px]">
                  terminal
                </span>
              </Link>
              <Link
                aria-label="Dashboard"
                className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center hover:text-primary transition-colors"
                href="/dashboard"
              >
                <span className="material-symbols-outlined text-[18px]">
                  forum
                </span>
              </Link>
              <Link
                aria-label="Support"
                className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center hover:text-primary transition-colors"
                href="mailto:help@cloudnote.io"
              >
                <span className="material-symbols-outlined text-[18px]">
                  mail
                </span>
              </Link>
            </div>
          </div>

          {/* 제품 */}
          <div className="space-y-3">
            <div className="text-label-md text-on-surface font-bold">제품</div>
            <ul className="space-y-2.5 text-body-sm text-on-surface-variant">
              <li>
                <Link
                  className="hover:text-primary transition-colors"
                  href="/#features"
                >
                  기능 소개
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-primary transition-colors"
                  href="/notes"
                >
                  워크스페이스 템플릿
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-primary transition-colors"
                  href="/payment"
                >
                  요금제 안내
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-primary transition-colors"
                  href="/dashboard"
                >
                  구독 관리
                </Link>
              </li>
            </ul>
          </div>

          {/* 회사 */}
          <div className="space-y-3">
            <div className="text-label-md text-on-surface font-bold">회사</div>
            <ul className="space-y-2.5 text-body-sm text-on-surface-variant">
              <li>
                <Link className="hover:text-primary transition-colors" href="/">
                  회사 소개
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-colors" href="/">
                  엔지니어링 블로그
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-colors" href="/">
                  채용 공고{" "}
                  <span className="bg-primary/10 text-primary text-[10px] px-1.5 py-0.5 rounded font-bold ml-1">
                    채용중
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-primary transition-colors"
                  href="mailto:help@cloudnote.io"
                >
                  파트너십 문의
                </Link>
              </li>
            </ul>
          </div>

          {/* 법적고지 */}
          <div className="space-y-3">
            <div className="text-label-md text-on-surface font-bold">
              법적고지
            </div>
            <ul className="space-y-2.5 text-body-sm text-on-surface-variant">
              <li>
                <Link className="hover:text-primary transition-colors" href="/">
                  서비스 이용약관
                </Link>
              </li>
              <li>
                <Link
                  className="hover:text-primary transition-colors font-semibold text-on-surface"
                  href="/"
                >
                  개인정보처리방침
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-colors" href="/">
                  보안 정책 가이드
                </Link>
              </li>
              <li>
                <Link className="hover:text-primary transition-colors" href="/">
                  서비스 가용성 리포트
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-body-sm text-on-surface-variant">
          <div>© 2025 CloudNote Inc. All rights reserved.</div>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              모든 시스템 정상 가동 중 (99.99%)
            </span>
            <span>한국어 (KR)</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
