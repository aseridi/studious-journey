CREATE TABLE public.feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    page_url TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'feedback',
    message TEXT NOT NULL,
    screenshot_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_feedback_user_id ON public.feedback(user_id);
CREATE INDEX idx_feedback_created_at ON public.feedback(created_at DESC);

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own feedback"
    ON public.feedback FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own feedback"
    ON public.feedback FOR SELECT
    USING (auth.uid() = user_id);

INSERT INTO storage.buckets (id, name, public)
VALUES ('feedback-screenshots', 'feedback-screenshots', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can upload feedback screenshots"
    ON storage.objects FOR INSERT
    WITH CHECK (bucket_id = 'feedback-screenshots' AND auth.role() = 'authenticated');

CREATE POLICY "Users can view feedback screenshots"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'feedback-screenshots' AND auth.role() = 'authenticated');
