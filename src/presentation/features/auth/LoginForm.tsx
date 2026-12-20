"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { resetPasswordAction, signInAction } from "@/app/auth/actions";
import type { AuthActionResult } from "@/src/domain/entities/AuthUser";
import { AlertBanner } from "@/src/presentation/components/AlertBanner";

const INITIAL_STATE: AuthActionResult = { success: false };

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    signInAction,
    INITIAL_STATE
  );
  const [showPassword, setShowPassword] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<AuthActionResult | null>(
    null
  );
  const [isResetPending, startResetTransition] = useTransition();
  const emailInputRef = useRef<HTMLInputElement>(null);

  function handlePasswordReset() {
    const email = emailInputRef.current?.value ?? "";
    startResetTransition(async () => {
      const result = await resetPasswordAction(email);
      setResetFeedback(result);
    });
  }

  const errorMessage = state.error ?? resetFeedback?.error;
  const successMessage = resetFeedback?.message ?? state.message;

  return (
    <form action={formAction} className="space-y-4">
      {errorMessage && (
        <AlertBanner variant="error">{errorMessage}</AlertBanner>
      )}

      {successMessage && (
        <AlertBanner variant="success">{successMessage}</AlertBanner>
      )}

      <div>
        <label
          className="block text-label-md text-on-surface font-semibold mb-1.5"
          htmlFor="login-email"
        >
          이메일 주소
        </label>
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-secondary text-[20px]">
            mail
          </span>
          <input
            ref={emailInputRef}
            autoComplete="email"
            className="w-full h-11 pl-10 pr-4 rounded-lg bg-surface-container-low focus:bg-surface-container-lowest text-on-surface text-body-md placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            id="login-email"
            name="email"
            placeholder="example@cloudnote.com"
            required
            type="email"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            className="block text-label-md text-on-surface font-semibold"
            htmlFor="login-password"
          >
            비밀번호
          </label>
          <button
            className="text-label-sm text-primary hover:underline font-medium disabled:opacity-50 cursor-pointer"
            disabled={isResetPending}
            onClick={handlePasswordReset}
            type="button"
          >
            {isResetPending ? "발송 중..." : "비밀번호 찾기"}
          </button>
        </div>
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-secondary text-[20px]">
            lock
          </span>
          <input
            autoComplete="current-password"
            className="w-full h-11 pl-10 pr-11 rounded-lg bg-surface-container-low focus:bg-surface-container-lowest text-on-surface text-body-md placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            id="login-password"
            name="password"
            placeholder="비밀번호 입력"
            required
            type={showPassword ? "text" : "password"}
          />
          <button
            aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
            className="absolute right-3 text-secondary hover:text-on-surface p-1 cursor-pointer"
            onClick={() => setShowPassword((prev) => !prev)}
            type="button"
          >
            <span className="material-symbols-outlined text-[20px]">
              {showPassword ? "visibility_off" : "visibility"}
            </span>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            className="w-4 h-4 rounded text-primary focus:ring-primary/30 accent-primary cursor-pointer"
            defaultChecked
            name="rememberMe"
            type="checkbox"
          />
          <span className="text-body-sm text-on-surface-variant">
            로그인 상태 유지
          </span>
        </label>
        <span className="text-label-sm text-outline">보안 연결 (TLS 1.3)</span>
      </div>

      <button
        className="w-full h-11 mt-2 rounded-lg bg-primary hover:bg-primary-container disabled:opacity-60 text-on-primary text-label-md font-semibold transition-colors duration-150 shadow-sm flex items-center justify-center gap-2 cursor-pointer"
        disabled={isPending}
        type="submit"
      >
        <span>{isPending ? "로그인 중..." : "로그인"}</span>
        <span className="material-symbols-outlined text-[18px]">
          arrow_forward
        </span>
      </button>
    </form>
  );
}
