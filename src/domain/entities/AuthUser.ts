export type AuthProvider = "google" | "kakao";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  passwordConfirm: string;
  agreedToTerms: boolean;
  redirectUrl: string;
}

export interface ResetPasswordInput {
  email: string;
  redirectUrl: string;
}

export interface AuthActionResult {
  success: boolean;
  message?: string;
  error?: string;
  redirectTo?: string;
  requiresEmailVerification?: boolean;
}
