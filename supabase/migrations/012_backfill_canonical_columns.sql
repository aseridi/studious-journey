UPDATE public.materials
SET material_type = type
WHERE material_type IS NULL AND type IS NOT NULL;

UPDATE public.materials
SET raw_text = content
WHERE raw_text IS NULL AND content IS NOT NULL;

UPDATE public.materials
SET file_url = file_path
WHERE file_url IS NULL AND file_path IS NOT NULL;

UPDATE public.materials
SET material_type = 'other', type = COALESCE(type, 'other')
WHERE material_type IS NULL;

UPDATE public.work_submissions
SET file_url = file_path
WHERE file_url IS NULL AND file_path IS NOT NULL;

UPDATE public.work_submissions
SET is_validated = is_valid
WHERE is_validated IS NULL AND is_valid IS NOT NULL;

UPDATE public.work_submissions
SET submitted_at = created_at
WHERE submitted_at IS NULL AND created_at IS NOT NULL;

UPDATE public.calendar_events
SET is_all_day = all_day
WHERE is_all_day IS NULL AND all_day IS NOT NULL;

UPDATE public.calendar_events
SET recurrence = to_jsonb(recurrence_rule)
WHERE recurrence IS NULL AND recurrence_rule IS NOT NULL;

SELECT 'materials missing material_type'  AS check, count(*) AS remaining
FROM public.materials WHERE material_type IS NULL
UNION ALL
SELECT 'materials type/material_type differ', count(*)
FROM public.materials WHERE type IS DISTINCT FROM material_type
UNION ALL
SELECT 'submissions missing file_url where file_path set', count(*)
FROM public.work_submissions WHERE file_url IS NULL AND file_path IS NOT NULL
UNION ALL
SELECT 'calendar missing is_all_day where all_day set', count(*)
FROM public.calendar_events WHERE is_all_day IS NULL AND all_day IS NOT NULL;
