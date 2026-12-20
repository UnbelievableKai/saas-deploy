import { describe, expect, it, vi } from "vitest";
import type { IAuthRepository } from "@/src/domain/repositories/IAuthRepository";
import { AuthUseCases } from "./AuthUseCases";

function createMockAuthRepo(): IAuthRepository {
  return {
    getCurrentUser: vi.fn().mockResolvedValue(null),
    signInWithPassword: vi.fn().mockResolvedValue({ success: true }),
    signUpWithPassword: vi.fn().mockResolvedValue({ success: true }),
    getOAuthSignInUrl: vi.fn().mockResolvedValue({
      success: true,
      redirectTo: "https://oauth.example.com",
    }),
    sendPasswordResetEmail: vi.fn().mockResolvedValue({ success: true }),
    signOut: vi.fn().mockResolvedValue({ success: true }),
  };
}

describe("AuthUseCases", () => {
  it("validates email and password on signIn", async () => {
    const repo = createMockAuthRepo();
    const uc = new AuthUseCases(repo);

    expect((await uc.signIn({ email: "invalid", password: "123" })).success).toBe(false);
    expect((await uc.signIn({ email: "a@b.com", password: "" })).success).toBe(false);
    expect((await uc.signIn({ email: "a@b.com", password: "secret" })).success).toBe(true);
    expect(repo.signInWithPassword).toHaveBeenCalledWith("a@b.com", "secret");
  });

  it("validates signUp complexity, match, and terms agreement", async () => {
    const repo = createMockAuthRepo();
    const uc = new AuthUseCases(repo);
    const base = {
      email: "user@cloudnote.io",
      password: "Password1!",
      passwordConfirm: "Password1!",
      agreedToTerms: true,
      redirectUrl: "http://localhost:3000/auth/callback",
    };

    expect((await uc.signUp({ ...base, email: "bad" })).success).toBe(false);
    expect((await uc.signUp({ ...base, password: "weak" })).success).toBe(false);
    expect((await uc.signUp({ ...base, passwordConfirm: "Other1!" })).success).toBe(false);
    expect((await uc.signUp({ ...base, agreedToTerms: false })).success).toBe(false);
    expect((await uc.signUp(base)).success).toBe(true);
  });

  it("delegates OAuth, password reset, getCurrentUser, and signOut", async () => {
    const repo = createMockAuthRepo();
    const uc = new AuthUseCases(repo);

    expect(await uc.getCurrentUser()).toBeNull();
    expect((await uc.startOAuth("google", "http://localhost/cb")).success).toBe(true);
    expect(
      (await uc.requestPasswordReset({ email: "bad", redirectUrl: "http://localhost" })).success
    ).toBe(false);
    expect(
      (await uc.requestPasswordReset({ email: "a@b.com", redirectUrl: "http://localhost" })).success
    ).toBe(true);
    expect((await uc.signOut()).success).toBe(true);
  });
});
