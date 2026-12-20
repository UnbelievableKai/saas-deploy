"use client";

import { useState, useTransition } from "react";
import { oauthSignInAction } from "@/app/auth/actions";
import type { AuthProvider } from "@/src/domain/entities/AuthUser";

interface SocialAuthButtonsProps {
  onError: (message: string) => void;
}

export function SocialAuthButtons({ onError }: SocialAuthButtonsProps) {
  const [isPending, startTransition] = useTransition();
  const [activeProvider, setActiveProvider] = useState<AuthProvider | null>(
    null
  );

  function handleOAuth(provider: AuthProvider) {
    setActiveProvider(provider);
    onError("");
    startTransition(async () => {
      const result = await oauthSignInAction(provider);
      if (!result.success && result.error) {
        onError(result.error);
        setActiveProvider(null);
      }
    });
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {/* Google Auth Button */}
      <button
        className="h-11 px-4 rounded-lg bg-surface-container-low hover:bg-surface-container disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5 text-on-surface text-label-md font-medium cursor-pointer"
        disabled={isPending}
        onClick={() => handleOAuth("google")}
        type="button"
      >
        <svg aria-hidden="true" className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            fill="#EA4335"
          />
        </svg>
        <span>{activeProvider === "google" ? "연결 중..." : "Google"}</span>
      </button>

      {/* Kakao Auth Button */}
      <button
        className="h-11 px-4 rounded-lg bg-kakao hover:bg-kakao-hover text-kakao-foreground disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5 text-label-md font-semibold cursor-pointer"
        disabled={isPending}
        onClick={() => handleOAuth("kakao")}
        type="button"
      >
        <svg
          aria-hidden="true"
          className="w-4 h-4 shrink-0"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M12 3c-5.523 0-10 3.582-10 8 0 2.848 1.865 5.36 4.688 6.72-.187.67-.678 2.433-.778 2.816-.124.475.174.47.367.342.152-.102 2.417-1.64 3.39-2.302.766.11 1.547.168 2.333.168 5.523 0 10-3.582 10-8s-4.477-8-10-8z" />
        </svg>
        <span>{activeProvider === "kakao" ? "연결 중..." : "카카오"}</span>
      </button>
    </div>
  );
}
