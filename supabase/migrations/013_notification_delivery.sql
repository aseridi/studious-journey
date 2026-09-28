ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS send_attempts INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_error TEXT,
  ADD COLUMN IF NOT EXISTS last_attempt_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_notifications_pending
  ON public.notifications (scheduled_for)
  WHERE is_sent = false;

COMMENT ON COLUMN public.notifications.send_attempts IS
  'Delivery attempts made. Rows are retried up to a limit, then left alone with last_error set.';
COMMENT ON COLUMN public.notifications.last_error IS
  'Why the most recent delivery attempt failed. NULL once delivered.';
