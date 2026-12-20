"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertBanner } from "@/src/presentation/components/AlertBanner";
import { MaterialIcon } from "@/src/presentation/components/MaterialIcon";
import { SegmentedTabs } from "@/src/presentation/components/SegmentedTabs";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";
import { SocialAuthButtons } from "./SocialAuthButtons";

type AuthMode = "login" | "register";

const AUTH_TABS = [
  { value: "login", label: "로그인" },
  { value: "register", label: "회원가입" },
] as const;

interface AuthFormPanelProps {
  initialMode?: AuthMode;
  initialError?: string;
}

export function AuthFormPanel({
  initialMode = "login",
  initialError,
}: AuthFormPanelProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [oauthError, setOauthError] = useState<string>(initialError ?? "");

  const isLogin = mode === "login";

  return (
    <section className="lg:w-1/2 w-full flex items-center justify-center p-6 sm:p-12 lg:p-16 bg-surface-container-lowest">
      <div className="w-full max-w-[440px] flex flex-col">
        {/* Mobile Logo fallback */}
        <div className="flex items-center gap-2 mb-8 lg:hidden">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-on-primary">
            <MaterialIcon className="text-[20px]" name="cloud_sync" />
          </div>
          <span className="text-headline-sm font-bold text-on-surface">
            CloudNote
          </span>
        </div>

        {/* Dynamic Header */}
        <div className="mb-6">
          <h2 className="text-headline-lg font-bold text-on-surface tracking-tight">
            {isLogin ? "다시 오신 것을 환영합니다" : "CloudNote 계정 생성"}
          </h2>
          <p className="text-body-md text-on-surface-variant mt-1">
            {isLogin
              ? "계정에 로그인하여 워크스페이스를 이어가세요."
              : "몇 초 만에 가입하고 지능형 노트를 시작하세요."}
          </p>
        </div>

        {/* Unified Segmented Tabs */}
        <SegmentedTabs
          className="mb-8"
          fullWidth
          onChange={(next) => {
            setMode(next);
            setOauthError("");
          }}
          options={AUTH_TABS}
          value={mode}
        />

        {oauthError && (
          <AlertBanner className="mb-4" variant="error">
            {oauthError}
          </AlertBanner>
        )}

        <div className="flex flex-col w-full">
          {isLogin ? <LoginForm /> : <RegisterForm />}
        </div>

        {/* Divider */}
        <div className="relative flex items-center justify-center my-6">
          <div className="w-full h-px bg-outline-variant/50" />
          <span className="absolute bg-surface-container-lowest px-3 text-label-sm text-outline">
            또는 간편 계속하기
          </span>
        </div>

        <SocialAuthButtons onError={setOauthError} />

        {/* Bottom Assistance */}
        <div className="mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="text-body-sm text-on-surface-variant">
            {isLogin ? (
              <>
                계정이 아직 없으신가요?
                <button
                  className="font-semibold text-primary hover:underline ml-1 cursor-pointer"
                  onClick={() => setMode("register")}
                  type="button"
                >
                  무료 회원가입
                </button>
              </>
            ) : (
              <>
                이미 계정이 있으신가요?
                <button
                  className="font-semibold text-primary hover:underline ml-1 cursor-pointer"
                  onClick={() => setMode("login")}
                  type="button"
                >
                  로그인하기
                </button>
              </>
            )}
          </div>
          <Link
            className="inline-flex items-center gap-1 text-label-sm text-secondary hover:text-on-surface transition-colors"
            href="mailto:help@cloudnote.io"
          >
            <MaterialIcon className="text-sm" name="contact_support" />
            <span>도움이 필요하신가요?</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
