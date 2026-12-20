import Link from "next/link";
import { formatKrwCurrency, type Plan } from "@/src/domain/entities/Plan";
import { MaterialIcon } from "@/src/presentation/components/MaterialIcon";
import { PlanCard } from "@/src/presentation/components/PlanCard";

interface LandingPricingProps {
  plans: Plan[];
}

export function LandingPricing({ plans }: LandingPricingProps) {
  return (
    <section className="w-full py-24 bg-surface" id="pricing">
      <div className="max-w-7xl mx-auto px-margin-desktop">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-label-sm text-primary uppercase tracking-wider font-bold">
            Clear &amp; Transparent Pricing
          </span>
          <h2 className="text-headline-xl text-on-surface mt-2 font-bold">
            합리적이고 유연한 요금제
          </h2>
          <p className="text-body-lg text-on-surface-variant mt-3">
            개인 연구자부터 글로벌 엔터프라이즈 팀까지, 필요에 꼭 맞는 최적의
            플랜을 선택해보세요.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {plans.map((plan) => {
            const isPro = plan.id === "pro";
            const isEnterprise = plan.id === "enterprise";
            const isFree = plan.id === "free";

            const action = isFree ? (
              <Link
                className="w-full h-11 rounded-lg bg-surface-container text-on-surface text-label-md hover:bg-surface-container-high transition-colors active:scale-95 font-semibold flex items-center justify-center"
                href="/auth?mode=register"
              >
                무료 시작하기
              </Link>
            ) : isPro ? (
              <Link
                className="w-full h-11 rounded-lg bg-primary text-on-primary text-label-md hover:bg-primary-container shadow-md transition-all active:scale-95 font-semibold flex items-center justify-center gap-1.5"
                href="/payment?plan=pro"
              >
                <span>Pro 시작하기</span>
                <MaterialIcon className="text-[16px]" name="arrow_forward" />
              </Link>
            ) : (
              <Link
                className="w-full h-11 rounded-lg bg-inverse-surface text-inverse-on-surface text-label-md hover:bg-on-surface transition-colors active:scale-95 font-semibold flex items-center justify-center"
                href="/payment?plan=enterprise"
              >
                엔터프라이즈 문의
              </Link>
            );

            return (
              <PlanCard
                key={plan.id}
                action={action}
                headerRight={
                  plan.badge ? (
                    <span
                      className={
                        isPro
                          ? "bg-primary-fixed text-on-primary-fixed px-3 py-1 rounded-full text-label-sm font-semibold"
                          : "bg-surface-container px-3 py-1 rounded-full text-label-sm text-on-surface-variant"
                      }
                    >
                      {plan.badge}
                    </span>
                  ) : null
                }
                highlighted={isPro}
                plan={plan}
                priceText={formatKrwCurrency(plan.monthlyPriceKrw)}
                showFreeDisabledFeature
                topBadge={isPro ? "인기 / BEST" : undefined}
                unitText={isEnterprise ? "/ 유저 / 월" : "/ 월"}
              />
            );
          })}
        </div>

        {/* 14-day Free Trial Callout */}
        <div className="mt-14 p-6 rounded-xl bg-surface-container-high/60 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <MaterialIcon className="text-primary text-[28px]" name="shield" />
            <div>
              <div className="text-headline-sm text-on-surface font-bold">
                14일 무료 체험 기간 제공
              </div>
              <div className="text-body-sm text-on-surface-variant">
                신용카드 등록 없이 Pro 요금제의 모든 강력한 기능을 즉시
                경험해보세요. 언제든지 해지 가능합니다.
              </div>
            </div>
          </div>
          <Link
            className="px-5 py-2.5 rounded-lg bg-surface-container-lowest text-primary text-label-md shadow-sm hover:bg-surface-container font-semibold whitespace-nowrap"
            href="/auth?mode=register"
          >
            체험판 바로가기
          </Link>
        </div>
      </div>
    </section>
  );
}
