ALTER TABLE public.ai_interaction_logs
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE;

UPDATE public.ai_interaction_logs
SET user_id = (context_metadata->>'user_id')::UUID
WHERE user_id IS NULL
  AND context_metadata ? 'user_id'
  AND (context_metadata->>'user_id') ~ '^[0-9a-fA-F-]{36}$';

CREATE INDEX IF NOT EXISTS idx_ai_logs_user_type_created
ON public.ai_interaction_logs(user_id, interaction_type, created_at DESC);

DROP POLICY IF EXISTS "Authenticated users can view AI logs" ON public.ai_interaction_logs;
DROP POLICY IF EXISTS "Users can view own AI logs" ON public.ai_interaction_logs;

CREATE POLICY "Users can view own AI logs"
  ON public.ai_interaction_logs
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
