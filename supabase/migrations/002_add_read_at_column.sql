ALTER TABLE public.notifications
ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_notifications_read_at
ON public.notifications(read_at)
WHERE read_at IS NOT NULL;

COMMENT ON COLUMN public.notifications.read_at IS
'Timestamp when the notification was marked as read';
