import "server-only";

/**
 * TossPayments 결제위젯 SDK v2 테스트 시크릿 키 (공식 문서 공용 샌드박스 키).
 */
const DEFAULT_TOSS_TEST_SECRET_KEY = "test_gsk_docs_OaPz8L5KdmQXkzRz3y47BMw6";

/**
 * TossPayments 자동결제(빌링) API 개별 연동 테스트 시크릿 키 (공식 문서 공용 샌드박스 키).
 * 프로덕션 환경에서는 반드시 서버 환경 변수 TOSS_BILLING_SECRET_KEY (test_sk_... / live_sk_...)를 설정해야 합니다.
 */
const DEFAULT_TOSS_BILLING_TEST_SECRET_KEY =
  "test_sk_zXLkKEypNArWmo50QzX3lmeaxYG5";

export function getTossSecretKey(): string {
  const secretKey = process.env.TOSS_SECRET_KEY?.trim();
  if (secretKey) {
    return secretKey;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Missing TOSS_SECRET_KEY environment variable in production."
    );
  }

  return DEFAULT_TOSS_TEST_SECRET_KEY;
}

export function getTossBillingSecretKey(): string {
  const billingSecret = process.env.TOSS_BILLING_SECRET_KEY?.trim();
  if (billingSecret) {
    return billingSecret;
  }

  const generalSecret = process.env.TOSS_SECRET_KEY?.trim();
  if (
    generalSecret &&
    !generalSecret.startsWith("test_gsk_") &&
    !generalSecret.startsWith("live_gsk_")
  ) {
    return generalSecret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Missing TOSS_BILLING_SECRET_KEY environment variable in production."
    );
  }

  return DEFAULT_TOSS_BILLING_TEST_SECRET_KEY;
}
