import type { Metadata } from "next";
import { Suspense } from "react";
import { GetDashboardDataUseCase } from "@/src/application/usecases/dashboard/GetDashboardDataUseCase";
import { SupabaseDashboardRepository } from "@/src/infrastructure/repositories/SupabaseDashboardRepository";
import { DashboardView } from "@/src/presentation/features/dashboard/DashboardView";

export const metadata: Metadata = {
  title: "구독 관리 및 플랜 — CloudNote",
  description:
    "CloudNote 구독 플랜, 리소스 사용량, 최근 활동 내역 및 협업 워크스페이스를 관리하세요.",
};

async function DashboardContainer() {
  const useCase = new GetDashboardDataUseCase(
    new SupabaseDashboardRepository()
  );
  const data = await useCase.execute();
  return <DashboardView data={data} />;
}

function DashboardFallback() {
  return (
    <div className="w-full max-w-[1400px] mx-auto px-margin-tablet lg:px-margin-desktop py-space-xl space-y-6 animate-pulse">
      <div className="h-44 rounded-xl bg-surface-container-lowest shadow-sm" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl">
        <div className="lg:col-span-7 h-72 rounded-xl bg-surface-container-lowest shadow-sm" />
        <div className="lg:col-span-5 h-72 rounded-xl bg-surface-container-lowest shadow-sm" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardContainer />
    </Suspense>
  );
}
