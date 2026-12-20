import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { CheckPaidAccessUseCase } from "@/src/application/usecases/auth/CheckPaidAccessUseCase";
import { SupabaseAccessRepository } from "@/src/infrastructure/repositories/SupabaseAccessRepository";
import { PrivateAppShell } from "@/src/presentation/components/PrivateAppShell";

async function PaidAccessGuard({ children }: { children: ReactNode }) {
  const useCase = new CheckPaidAccessUseCase(new SupabaseAccessRepository());
  const decision = await useCase.execute();

  if (!decision.allowed && decision.redirectTo) {
    redirect(decision.redirectTo);
  }

  return <>{children}</>;
}

function PrivateFallback() {
  return (
    <div className="w-full max-w-[1400px] mx-auto px-margin-desktop py-space-xl space-y-6 animate-pulse">
      <div className="h-36 rounded-xl bg-surface-container-lowest shadow-sm" />
      <div className="h-72 rounded-xl bg-surface-container-lowest shadow-sm" />
    </div>
  );
}

export default function PrivateLayout({ children }: { children: ReactNode }) {
  return (
    <PrivateAppShell>
      <Suspense fallback={<PrivateFallback />}>
        <PaidAccessGuard>{children}</PaidAccessGuard>
      </Suspense>
    </PrivateAppShell>
  );
}
