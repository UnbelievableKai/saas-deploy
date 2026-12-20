import "server-only";
import type {
  AuthActionResult,
  AuthProvider,
  AuthUser,
} from "@/src/domain/entities/AuthUser";
import type { IAuthRepository } from "@/src/domain/repositories/IAuthRepository";
import { createClient } from "@/src/infrastructure/supabase/server";

function mapAuthErrorMessage(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "이메일 또는 비밀번호가 올바르지 않습니다.";
  }
  if (lower.includes("email not confirmed")) {
    return "이메일 인증이 완료되지 않았습니다. 받은 편지함을 확인해주세요.";
  }
  if (lower.includes("user already registered")) {
    return "이미 가입된 이메일 주소입니다. 로그인을 시도해주세요.";
  }
  if (lower.includes("password should be at least")) {
    return "비밀번호는 최소 8자 이상이어야 합니다.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.";
  }
  return message;
}

export class SupabaseAuthRepository implements IAuthRepository {
  async getCurrentUser(): Promise<AuthUser | null> {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    return {
      id: user.id,
      email: user.email ?? "",
      fullName:
        (user.user_metadata?.full_name as string | undefined) ??
        (user.user_metadata?.name as string | undefined) ??
        null,
      avatarUrl:
        (user.user_metadata?.avatar_url as string | undefined) ??
        (user.user_metadata?.picture as string | undefined) ??
        null,
    };
  }

  async signInWithPassword(
    email: string,
    password: string
  ): Promise<AuthActionResult> {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { success: false, error: mapAuthErrorMessage(error.message) };
    }

    return { success: true, redirectTo: "/" };
  }

  async signUpWithPassword(
    email: string,
    password: string,
    emailRedirectTo: string
  ): Promise<AuthActionResult> {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo,
      },
    });

    if (error) {
      return { success: false, error: mapAuthErrorMessage(error.message) };
    }

    if (data.session) {
      return {
        success: true,
        message: "계정이 생성되었습니다. 워크스페이스로 이동합니다.",
        redirectTo: "/",
      };
    }

    return {
      success: true,
      requiresEmailVerification: true,
      message:
        "인증 메일을 발송했습니다. 이메일의 링크를 클릭해 가입을 완료해주세요.",
    };
  }

  async getOAuthSignInUrl(
    provider: AuthProvider,
    redirectTo: string
  ): Promise<AuthActionResult> {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
      },
    });

    if (error || !data.url) {
      return {
        success: false,
        error: error
          ? mapAuthErrorMessage(error.message)
          : "소셜 로그인을 시작할 수 없습니다.",
      };
    }

    return { success: true, redirectTo: data.url };
  }

  async sendPasswordResetEmail(
    email: string,
    redirectTo: string
  ): Promise<AuthActionResult> {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });

    if (error) {
      return { success: false, error: mapAuthErrorMessage(error.message) };
    }

    return {
      success: true,
      message:
        "비밀번호 재설정 링크를 이메일로 발송했습니다. 받은 편지함을 확인해주세요.",
    };
  }

  async signOut(): Promise<AuthActionResult> {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      return { success: false, error: mapAuthErrorMessage(error.message) };
    }

    return { success: true, redirectTo: "/auth" };
  }
}
