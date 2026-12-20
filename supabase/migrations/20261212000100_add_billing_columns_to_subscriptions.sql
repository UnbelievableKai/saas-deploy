-- =============================================================================
-- Migration 05: Add TossPayments Billing Columns to public.subscriptions
-- =============================================================================

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS billing_key text,
  ADD COLUMN IF NOT EXISTS customer_key text,
  ADD COLUMN IF NOT EXISTS billing_interval_days integer NOT NULL DEFAULT 30
    CHECK (billing_interval_days > 0),
  ADD COLUMN IF NOT EXISTS billing_key_issued_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_subscriptions_next_billing_at
  ON public.subscriptions(next_billing_at)
  WHERE billing_key IS NOT NULL AND status = 'active';

COMMENT ON COLUMN public.subscriptions.billing_key IS
  'TossPayments recurring billing key issued via POST /v1/billing/authorizations/issue';
COMMENT ON COLUMN public.subscriptions.customer_key IS
  'TossPayments unique customer identifier used for billing auth & recurring charges';
COMMENT ON COLUMN public.subscriptions.billing_interval_days IS
  'Recurring billing interval in days (default: 30 days)';
