import type {
  AuthActionResult,
  AuthProvider,
  AuthUser,
} from "../entities/AuthUser";

export interface IAuthRepository {
  getCurrentUser(): Promise<AuthUser | null>;
  signInWithPassword(email: string, password: string): Promise<AuthActionResult>;
  signUpWithPassword(
    email: string,
    password: string,
    emailRedirectTo: string
  ): Promise<AuthActionResult>;
  getOAuthSignInUrl(
    provider: AuthProvider,
    redirectTo: string
  ): Promise<AuthActionResult>;
  sendPasswordResetEmail(
    email: string,
    redirectTo: string
  ): Promise<AuthActionResult>;
  signOut(): Promise<AuthActionResult>;
}
