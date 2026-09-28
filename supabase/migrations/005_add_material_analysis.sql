CREATE TABLE IF NOT EXISTS material_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id UUID NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  key_concepts JSONB DEFAULT '[]'::jsonb,
  flashcards JSONB DEFAULT '[]'::jsonb,
  practice_questions JSONB DEFAULT '[]'::jsonb,
  summary TEXT,
  structured_content TEXT,

  analysis_version VARCHAR(50) DEFAULT '1.0',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(material_id)
);

CREATE INDEX idx_material_analysis_material_id ON material_analysis(material_id);
CREATE INDEX idx_material_analysis_user_id ON material_analysis(user_id);
CREATE INDEX idx_material_analysis_created_at ON material_analysis(created_at);

ALTER TABLE material_analysis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own material analysis"
  ON material_analysis
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own material analysis"
  ON material_analysis
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own material analysis"
  ON material_analysis
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own material analysis"
  ON material_analysis
  FOR DELETE
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION update_material_analysis_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER material_analysis_updated_at
  BEFORE UPDATE ON material_analysis
  FOR EACH ROW
  EXECUTE FUNCTION update_material_analysis_updated_at();

ALTER TABLE materials
  ADD COLUMN IF NOT EXISTS has_analysis BOOLEAN DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_materials_has_analysis ON materials(has_analysis);

COMMENT ON TABLE material_analysis IS 'Stores AI-generated analysis results for course materials including key concepts, flashcards, and practice questions';
COMMENT ON COLUMN material_analysis.analysis_version IS 'Tracks which version of the AI model/prompt was used for this analysis';
COMMENT ON COLUMN materials.has_analysis IS 'Quick lookup to check if a material has been analyzed without joining the analysis table';
