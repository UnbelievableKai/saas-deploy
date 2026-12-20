import type {
  AuthActionResult,
  AuthProvider,
  AuthUser,
  ResetPasswordInput,
  SignInInput,
  SignUpInput,
} from "@/src/domain/entities/AuthUser";
import type { IAuthRepository } from "@/src/domain/repositories/IAuthRepository";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_COMPLEXITY_REGEX =
  /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export class AuthUseCases {
  constructor(private readonly authRepository: IAuthRepository) {}

  async getCurrentUser(): Promise<AuthUser | null> {
    return this.authRepository.getCurrentUser();
  }

  async signIn(input: SignInInput): Promise<AuthActionResult> {
    const email = input.email.trim();
    if (!EMAIL_REGEX.test(email)) {
      return { success: false, error: "올바른 이메일 주소를 입력해주세요." };
    }
    if (!input.password) {
      return { success: false, error: "비밀번호를 입력해주세요." };
    }

    return this.authRepository.signInWithPassword(email, input.password);
  }

  async signUp(input: SignUpInput): Promise<AuthActionResult> {
    const email = input.email.trim();
    if (!EMAIL_REGEX.test(email)) {
      return { success: false, error: "올바른 이메일 주소를 입력해주세요." };
    }
    if (!PASSWORD_COMPLEXITY_REGEX.test(input.password)) {
      return {
        success: false,
        error: "비밀번호는 영문, 숫자, 특수문자 조합 8자 이상이어야 합니다.",
      };
    }
    if (input.password !== input.passwordConfirm) {
      return { success: false, error: "비밀번호가 서로 일치하지 않습니다." };
    }
    if (!input.agreedToTerms) {
      return {
        success: false,
        error: "이용약관 및 개인정보 처리방침에 동의해주세요.",
      };
    }

    return this.authRepository.signUpWithPassword(
      email,
      input.password,
      input.redirectUrl
    );
  }

  async startOAuth(
    provider: AuthProvider,
    redirectTo: string
  ): Promise<AuthActionResult> {
    return this.authRepository.getOAuthSignInUrl(provider, redirectTo);
  }

  async requestPasswordReset(
    input: ResetPasswordInput
  ): Promise<AuthActionResult> {
    const email = input.email.trim();
    if (!EMAIL_REGEX.test(email)) {
      return {
        success: false,
        error: "비밀번호 재설정 링크를 받을 올바른 이메일 주소를 입력해주세요.",
      };
    }

    return this.authRepository.sendPasswordResetEmail(email, input.redirectUrl);
  }

  async signOut(): Promise<AuthActionResult> {
    return this.authRepository.signOut();
  }
}
