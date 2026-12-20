-- =============================================================================
-- Migration 01: Core Tables (Users, Workspaces, Plans, Subscriptions, Payments)
-- =============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- Utility: Auto-update updated_at timestamp
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. public.users (Synced from auth.users via trigger)
--    All other public schema tables reference public.users(id).
-- -----------------------------------------------------------------------------
CREATE TABLE public.users (
  id                  uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email               text NOT NULL UNIQUE,
  full_name           text,
  avatar_url          text,
  job_title           text,
  locale              text NOT NULL DEFAULT 'ko-KR',
  storage_used_bytes  bigint NOT NULL DEFAULT 0 CHECK (storage_used_bytes >= 0),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.users IS 'Application user profiles synchronized from auth.users';

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. public.workspaces
-- -----------------------------------------------------------------------------
CREATE TABLE public.workspaces (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id    uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name        text NOT NULL,
  slug        text UNIQUE,
  region      text NOT NULL DEFAULT 'KR-SEOUL-01',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_workspaces_owner_id ON public.workspaces(owner_id);

CREATE TRIGGER trg_workspaces_updated_at
  BEFORE UPDATE ON public.workspaces
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. public.workspace_members
-- -----------------------------------------------------------------------------
CREATE TABLE public.workspace_members (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id       uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role          text NOT NULL DEFAULT 'editor'
                CHECK (role IN ('owner', 'admin', 'editor', 'viewer')),
  title         text,
  invited_by    uuid REFERENCES public.users(id) ON DELETE SET NULL,
  joined_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, user_id)
);

CREATE INDEX idx_workspace_members_user_id ON public.workspace_members(user_id);
CREATE INDEX idx_workspace_members_workspace_id ON public.workspace_members(workspace_id);

-- -----------------------------------------------------------------------------
-- 4. public.workspace_invitations
-- -----------------------------------------------------------------------------
CREATE TABLE public.workspace_invitations (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  email         text NOT NULL,
  role          text NOT NULL DEFAULT 'editor'
                CHECK (role IN ('admin', 'editor', 'viewer')),
  token         text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  invited_by    uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status        text NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  expires_at    timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_workspace_invitations_workspace_id ON public.workspace_invitations(workspace_id);
CREATE INDEX idx_workspace_invitations_email ON public.workspace_invitations(lower(email));

-- -----------------------------------------------------------------------------
-- 5. public.plans (Free / Pro / Enterprise catalog)
-- -----------------------------------------------------------------------------
CREATE TABLE public.plans (
  id                        text PRIMARY KEY CHECK (id IN ('free', 'pro', 'enterprise')),
  name                      text NOT NULL,
  tagline                   text NOT NULL,
  badge                     text,
  monthly_price_krw         integer NOT NULL CHECK (monthly_price_krw >= 0),
  annual_price_krw          integer NOT NULL CHECK (annual_price_krw >= 0),
  max_notes                 integer,      -- NULL = unlimited
  storage_limit_bytes       bigint,       -- NULL = unlimited
  monthly_ai_summary_limit  integer,      -- 0 = disabled, NULL = unlimited
  max_collaborators         integer,      -- NULL = unlimited
  version_retention_days    integer NOT NULL DEFAULT 7,
  features                  jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active                 boolean NOT NULL DEFAULT true,
  sort_order                integer NOT NULL DEFAULT 0,
  created_at                timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.plans (
  id, name, tagline, badge,
  monthly_price_krw, annual_price_krw,
  max_notes, storage_limit_bytes, monthly_ai_summary_limit,
  max_collaborators, version_retention_days, features, sort_order
) VALUES
(
  'free',
  'Free',
  '스마트한 일상 메모와 간단한 정리를 시작하는 입문자용 플랜',
  '개인용 기본',
  0, 0,
  50, 1073741824, 0,
  1, 7,
  '["개인 기본 메모 기능", "최대 50개 노트 생성", "1GB 고속 저장공간", "기본 키워드 검색"]'::jsonb,
  1
),
(
  'pro',
  'Pro',
  'AI의 강력한 정제 기능과 무제한 메모로 업무 생산성을 극대화',
  '전문가 추천',
  9900, 99000,
  NULL, 107374182400, 150,
  5, 30,
  '["무제한 메모 및 프로젝트 생성", "100GB 초고속 클라우드 저장공간", "AI 자동 요약 및 키워드 추출 (월 150회)", "양방향 하이퍼링크 및 지식 그래프 맵", "실시간 클라우드 동기화 & 버전 기록 (30일)"]'::jsonb,
  2
),
(
  'enterprise',
  'Enterprise',
  '엄격한 사내 보안 기준과 맞춤형 AI 모델이 필요한 비즈니스 팀',
  '조직 및 기업',
  29900, 299000,
  NULL, NULL, NULL,
  NULL, 365,
  '["Pro 플랜의 모든 기능 포함", "무제한 엔터프라이즈 스토리지", "팀 공유 워크스페이스 & 세부 권한 제어", "맞춤형 사내 AI 모델(Fine-tuning) 연동", "전담 매니저 및 24/7 SLA (99.9%+)", "SSO/SAML 통합 및 보안 감사 로그"]'::jsonb,
  3
)
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 6. public.subscriptions
-- -----------------------------------------------------------------------------
CREATE TABLE public.subscriptions (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 uuid NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  plan_id                 text NOT NULL DEFAULT 'free' REFERENCES public.plans(id),
  billing_cycle           text NOT NULL DEFAULT 'monthly'
                          CHECK (billing_cycle IN ('monthly', 'annual')),
  status                  text NOT NULL DEFAULT 'active'
                          CHECK (status IN ('active', 'trialing', 'past_due', 'canceled', 'expired')),
  payment_method_type     text CHECK (payment_method_type IN ('card', 'kakao', 'naver', 'toss')),
  payment_method_label    text,
  payment_method_last4    text,
  current_period_start    timestamptz NOT NULL DEFAULT now(),
  current_period_end      timestamptz,
  next_billing_at         timestamptz,
  cancel_at_period_end    boolean NOT NULL DEFAULT false,
  canceled_at             timestamptz,
  ai_summary_used_count   integer NOT NULL DEFAULT 0 CHECK (ai_summary_used_count >= 0),
  ai_summary_reset_at     timestamptz NOT NULL DEFAULT (date_trunc('month', now()) + interval '1 month'),
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_subscriptions_plan_id ON public.subscriptions(plan_id);
CREATE INDEX idx_subscriptions_status ON public.subscriptions(status);

CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. public.payments (Orders & Receipts)
-- -----------------------------------------------------------------------------
CREATE TABLE public.payments (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number           text NOT NULL UNIQUE,
  user_id                uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subscription_id        uuid REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  plan_id                text NOT NULL REFERENCES public.plans(id),
  billing_cycle          text NOT NULL CHECK (billing_cycle IN ('monthly', 'annual')),
  payment_method         text NOT NULL CHECK (payment_method IN ('card', 'kakao', 'naver', 'toss')),
  payment_method_detail  text,
  subtotal_krw           integer NOT NULL CHECK (subtotal_krw >= 0),
  vat_krw                integer NOT NULL CHECK (vat_krw >= 0),
  total_amount_krw       integer NOT NULL CHECK (total_amount_krw >= 0),
  status                 text NOT NULL DEFAULT 'pending'
                         CHECK (status IN ('pending', 'paid', 'failed', 'refunded', 'canceled')),
  approved_at            timestamptz,
  next_billing_at        timestamptz,
  receipt_url            text,
  pg_transaction_id      text,
  created_at             timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_payments_user_id ON public.payments(user_id, created_at DESC);
CREATE INDEX idx_payments_subscription_id ON public.payments(subscription_id);
