import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthUseCases } from "@/src/application/usecases/auth/AuthUseCases";
import { SupabaseAuthRepository } from "@/src/infrastructure/repositories/SupabaseAuthRepository";
import { AuthBrandPanel } from "@/src/presentation/features/auth/AuthBrandPanel";
import { AuthFormPanel } from "@/src/presentation/features/auth/AuthFormPanel";

export const metadata: Metadata = {
  title: "로그인 및 회원가입 — CloudNote",
  description:
    "CloudNote 계정에 로그인하거나 무료 계정을 생성하여 지능형 클라우드 워크스페이스를 시작하세요.",
};

interface AuthPageProps {
  searchParams: Promise<{ mode?: string; error?: string }>;
}

async function AuthFormContainer({ searchParams }: AuthPageProps) {
  const authUseCases = new AuthUseCases(new SupabaseAuthRepository());
  const currentUser = await authUseCases.getCurrentUser();

  if (currentUser) {
    redirect("/");
  }

  const params = await searchParams;
  const initialMode = params.mode === "register" ? "register" : "login";

  return (
    <AuthFormPanel initialError={params.error} initialMode={initialMode} />
  );
}

function AuthFormFallback() {
  return (
    <section className="lg:w-1/2 w-full flex items-center justify-center p-6 sm:p-12 lg:p-16 bg-surface-container-lowest">
      <div className="w-full max-w-[440px] space-y-6 animate-pulse">
        <div className="h-8 w-56 bg-surface-container rounded-lg" />
        <div className="h-11 w-full bg-surface-container-low rounded-xl" />
        <div className="space-y-4">
          <div className="h-11 w-full bg-surface-container-low rounded-lg" />
          <div className="h-11 w-full bg-surface-container-low rounded-lg" />
          <div className="h-11 w-full bg-surface-container rounded-lg" />
        </div>
      </div>
    </section>
  );
}

export default function AuthPage({ searchParams }: AuthPageProps) {
  return (
    <main className="w-full flex-1 flex flex-col">
      <div className="w-full min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row bg-surface">
        <AuthBrandPanel />
        <Suspense fallback={<AuthFormFallback />}>
          <AuthFormContainer searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
