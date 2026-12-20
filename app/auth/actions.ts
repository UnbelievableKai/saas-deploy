"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthUseCases } from "@/src/application/usecases/auth/AuthUseCases";
import type {
  AuthActionResult,
  AuthProvider,
} from "@/src/domain/entities/AuthUser";
import { clearPaidAccessCookie } from "@/src/infrastructure/payments/paidAccessCookie";
import { SupabaseAuthRepository } from "@/src/infrastructure/repositories/SupabaseAuthRepository";

async function getOrigin(): Promise<string> {
  const headerStore = await headers();
  const origin = headerStore.get("origin");
  if (origin) return origin;

  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : "http://localhost:3000";
}

function createAuthUseCases() {
  return new AuthUseCases(new SupabaseAuthRepository());
}

export async function signInAction(
  _prevState: AuthActionResult,
  formData: FormData
): Promise<AuthActionResult> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const useCases = createAuthUseCases();
  const result = await useCases.signIn({ email, password });

  if (result.success && result.redirectTo) {
    redirect(result.redirectTo);
  }

  return result;
}

export async function signUpAction(
  _prevState: AuthActionResult,
  formData: FormData
): Promise<AuthActionResult> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const passwordConfirm = String(formData.get("passwordConfirm") ?? "");
  const agreedToTerms = formData.get("termsAgree") === "on";
  const origin = await getOrigin();

  const useCases = createAuthUseCases();
  const result = await useCases.signUp({
    email,
    password,
    passwordConfirm,
    agreedToTerms,
    redirectUrl: `${origin}/auth/callback`,
  });

  if (result.success && result.redirectTo) {
    redirect(result.redirectTo);
  }

  return result;
}

export async function oauthSignInAction(
  provider: AuthProvider
): Promise<AuthActionResult> {
  const origin = await getOrigin();
  const useCases = createAuthUseCases();
  const result = await useCases.startOAuth(
    provider,
    `${origin}/auth/callback`
  );

  if (result.success && result.redirectTo) {
    redirect(result.redirectTo);
  }

  return result;
}

export async function resetPasswordAction(
  email: string
): Promise<AuthActionResult> {
  const origin = await getOrigin();
  const useCases = createAuthUseCases();
  return useCases.requestPasswordReset({
    email,
    redirectUrl: `${origin}/auth/callback?next=/auth`,
  });
}

export async function signOutAction(): Promise<void> {
  const useCases = createAuthUseCases();
  await useCases.signOut();
  await clearPaidAccessCookie();
  redirect("/auth");
}
