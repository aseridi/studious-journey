SELECT c.id,
       c.code,
       c.name,
       c.created_at,
       (SELECT count(*) FROM public.calendar_events e WHERE e.course_id = c.id) AS events,
       (SELECT count(*) FROM public.assignments   a WHERE a.course_id = c.id) AS assignments,
       (SELECT count(*) FROM public.materials     m WHERE m.course_id = c.id) AS materials
FROM public.courses c
WHERE c.is_active = false
ORDER BY c.created_at DESC;
