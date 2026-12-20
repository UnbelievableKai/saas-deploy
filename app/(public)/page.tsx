import { Suspense } from "react";
import { GetPlansUseCase } from "@/src/application/usecases/plans/GetPlansUseCase";
import { SupabasePlanRepository } from "@/src/infrastructure/repositories/SupabasePlanRepository";
import { LandingFeatures } from "@/src/presentation/features/landing/LandingFeatures";
import { LandingHero } from "@/src/presentation/features/landing/LandingHero";
import { LandingPricing } from "@/src/presentation/features/landing/LandingPricing";

async function PricingSectionContainer() {
  const getPlans = new GetPlansUseCase(new SupabasePlanRepository());
  const plans = await getPlans.execute();
  return <LandingPricing plans={plans} />;
}

function PricingFallback() {
  return (
    <section className="w-full py-24 bg-surface">
      <div className="max-w-7xl mx-auto px-margin-desktop grid grid-cols-1 md:grid-cols-3 gap-8">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-96 rounded-xl bg-surface-container-lowest shadow-sm animate-pulse"
          />
        ))}
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <main className="w-full bg-surface flex-1">
      <div className="flex flex-col w-full">
        <LandingHero />
        <LandingFeatures />
        <Suspense fallback={<PricingFallback />}>
          <PricingSectionContainer />
        </Suspense>
      </div>
    </main>
  );
}
