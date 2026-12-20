"use client";

import { useActionState, useState } from "react";
import { signUpAction } from "@/app/auth/actions";
import type { AuthActionResult } from "@/src/domain/entities/AuthUser";
import { AlertBanner } from "@/src/presentation/components/AlertBanner";

const INITIAL_STATE: AuthActionResult = { success: false };

export function RegisterForm() {
  const [state, formAction, isPending] = useActionState(
    signUpAction,
    INITIAL_STATE
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="space-y-4">
      {state.error && <AlertBanner variant="error">{state.error}</AlertBanner>}

      {state.success && state.message && (
        <AlertBanner variant="success">{state.message}</AlertBanner>
      )}

      <div>
        <label
          className="block text-label-md text-on-surface font-semibold mb-1.5"
          htmlFor="register-email"
        >
          업무용 또는 개인 이메일
        </label>
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-secondary text-[20px]">
            mail
          </span>
          <input
            autoComplete="email"
            className="w-full h-11 pl-10 pr-4 rounded-lg bg-surface-container-low focus:bg-surface-container-lowest text-on-surface text-body-md placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            id="register-email"
            name="email"
            placeholder="name@company.com"
            required
            type="email"
          />
        </div>
      </div>

      <div>
        <label
          className="block text-label-md text-on-surface font-semibold mb-1.5"
          htmlFor="register-password"
        >
          비밀번호
        </label>
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-secondary text-[20px]">
            lock
          </span>
          <input
            autoComplete="new-password"
            className="w-full h-11 pl-10 pr-11 rounded-lg bg-surface-container-low focus:bg-surface-container-lowest text-on-surface text-body-md placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            id="register-password"
            minLength={8}
            name="password"
            placeholder="영문, 숫자, 특수문자 조합 8자 이상"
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

      <div>
        <label
          className="block text-label-md text-on-surface font-semibold mb-1.5"
          htmlFor="register-password-confirm"
        >
          비밀번호 재확인
        </label>
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-secondary text-[20px]">
            lock_reset
          </span>
          <input
            autoComplete="new-password"
            className="w-full h-11 pl-10 pr-4 rounded-lg bg-surface-container-low focus:bg-surface-container-lowest text-on-surface text-body-md placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            id="register-password-confirm"
            minLength={8}
            name="passwordConfirm"
            placeholder="동일한 비밀번호를 입력해주세요"
            required
            type={showPassword ? "text" : "password"}
          />
        </div>
      </div>

      {/* Policy Agreement */}
      <div className="bg-surface-container-low/60 p-3 rounded-lg flex items-start gap-2.5">
        <input
          className="w-4 h-4 mt-0.5 rounded text-primary focus:ring-primary/30 accent-primary cursor-pointer shrink-0"
          id="terms-agree"
          name="termsAgree"
          required
          type="checkbox"
        />
        <label
          className="text-body-sm text-on-surface-variant cursor-pointer"
          htmlFor="terms-agree"
        >
          <span className="font-semibold text-on-surface">이용약관</span> 및{" "}
          <span className="font-semibold text-on-surface">
            개인정보 처리방침
          </span>
          에 동의합니다. (필수)
        </label>
      </div>

      <button
        className="w-full h-11 mt-2 rounded-lg bg-primary hover:bg-primary-container disabled:opacity-60 text-on-primary text-label-md font-semibold transition-colors duration-150 shadow-sm flex items-center justify-center gap-2 cursor-pointer"
        disabled={isPending}
        type="submit"
      >
        <span>{isPending ? "계정 생성 중..." : "무료 계정 생성"}</span>
        <span className="material-symbols-outlined text-[18px]">
          person_add
        </span>
      </button>
    </form>
  );
}
