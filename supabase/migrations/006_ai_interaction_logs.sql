CREATE TABLE IF NOT EXISTS ai_interaction_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  interaction_type TEXT NOT NULL,

  model TEXT NOT NULL,

  messages JSONB,

  prompt_text TEXT,

  temperature FLOAT,
  max_tokens INTEGER,

  response_content TEXT,

  response_metadata JSONB,

  duration_ms INTEGER,

  error TEXT,

  context_metadata JSONB,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ai_logs_type ON ai_interaction_logs(interaction_type);
CREATE INDEX idx_ai_logs_created ON ai_interaction_logs(created_at DESC);
CREATE INDEX idx_ai_logs_model ON ai_interaction_logs(model);

CREATE INDEX idx_ai_logs_user ON ai_interaction_logs((context_metadata->>'user_id'));

ALTER TABLE ai_interaction_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view AI logs"
  ON ai_interaction_logs
  FOR SELECT
  TO authenticated
  USING (true);
