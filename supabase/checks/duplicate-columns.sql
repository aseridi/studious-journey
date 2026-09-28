SELECT 'materials.type vs material_type' AS pair, count(*) AS disagreements
FROM public.materials
WHERE type IS DISTINCT FROM material_type

UNION ALL SELECT 'materials.content vs raw_text', count(*)
FROM public.materials WHERE content IS DISTINCT FROM raw_text

UNION ALL SELECT 'materials.file_path vs file_url', count(*)
FROM public.materials WHERE file_path IS DISTINCT FROM file_url

UNION ALL SELECT 'calendar_events.is_all_day vs all_day', count(*)
FROM public.calendar_events WHERE is_all_day IS DISTINCT FROM all_day

UNION ALL SELECT 'calendar_events.recurrence vs recurrence_rule', count(*)
FROM public.calendar_events WHERE recurrence IS DISTINCT FROM recurrence_rule

UNION ALL SELECT 'work_submissions.file_path vs file_url', count(*)
FROM public.work_submissions WHERE file_path IS DISTINCT FROM file_url

UNION ALL SELECT 'work_submissions.is_valid vs is_validated', count(*)
FROM public.work_submissions WHERE is_valid IS DISTINCT FROM is_validated

UNION ALL SELECT 'work_submissions.submitted_at vs created_at', count(*)
FROM public.work_submissions WHERE submitted_at IS DISTINCT FROM created_at

ORDER BY disagreements DESC, pair;
