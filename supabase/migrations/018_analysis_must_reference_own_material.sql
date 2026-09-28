DROP POLICY IF EXISTS "Users can insert their own material analysis" ON public.material_analysis;

CREATE POLICY "Users can insert their own material analysis"
  ON public.material_analysis FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND material_id IN (
      SELECT id FROM public.materials WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can update their own material analysis" ON public.material_analysis;

CREATE POLICY "Users can update their own material analysis"
  ON public.material_analysis FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND material_id IN (
      SELECT id FROM public.materials WHERE user_id = auth.uid()
    )
  );

COMMENT ON TABLE public.material_analysis IS
  'AI analysis of a material. UNIQUE(material_id) is global, so the insert and '
  'update policies verify the material is the caller''s own - otherwise the '
  'first writer could occupy another user''s slot permanently. See 018.';

SELECT policyname, cmd, with_check
FROM pg_policies
WHERE tablename = 'material_analysis' AND cmd IN ('INSERT', 'UPDATE')
ORDER BY cmd;
