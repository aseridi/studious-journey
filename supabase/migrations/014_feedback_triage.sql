ALTER TABLE public.feedback
  ADD COLUMN IF NOT EXISTS read_at     TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS admin_notes TEXT;

CREATE INDEX IF NOT EXISTS idx_feedback_unread
  ON public.feedback (created_at DESC)
  WHERE read_at IS NULL;

COMMENT ON COLUMN public.feedback.read_at IS
  'When an admin first opened this report. NULL means it is still unread and counts toward the badge.';
COMMENT ON COLUMN public.feedback.resolved_at IS
  'When the underlying issue was dealt with. Independent of read_at — seeing a report is not fixing it.';
