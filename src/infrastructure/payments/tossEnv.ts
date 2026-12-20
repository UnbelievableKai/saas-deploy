/**
 * TossPayments 결제위젯 SDK v2 테스트 클라이언트 키 (공식 문서 공용 샌드박스 키).
 */
export const DEFAULT_TOSS_TEST_CLIENT_KEY =
  "test_gck_docs_Ovk5rk1EwkEbP0W43n07xlzm";

/**
 * TossPayments 자동결제(빌링) SDK v2 API 개별 연동 테스트 클라이언트 키 (공식 문서 공용 샌드박스 키).
 * 실제 상점 연동 시 .env에 NEXT_PUBLIC_TOSS_BILLING_CLIENT_KEY (test_ck_... / live_ck_...)를 설정하세요.
 */
export const DEFAULT_TOSS_BILLING_TEST_CLIENT_KEY =
  "test_ck_D5GePWvyJnrK0W0k6q8gLzN97Eoq";

export function getTossClientKey(): string {
  return (
    process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY?.trim() ||
    DEFAULT_TOSS_TEST_CLIENT_KEY
  );
}

export function getTossBillingClientKey(): string {
  const billingKey = process.env.NEXT_PUBLIC_TOSS_BILLING_CLIENT_KEY?.trim();
  if (billingKey) return billingKey;

  const generalKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY?.trim();
  if (generalKey && !generalKey.startsWith("test_gck_") && !generalKey.startsWith("live_gck_")) {
    return generalKey;
  }

  return DEFAULT_TOSS_BILLING_TEST_CLIENT_KEY;
}
