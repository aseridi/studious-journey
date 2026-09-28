SELECT c.code,
       e.title                                            AS event_title,
       a.title                                            AS assignment_kept,
       e.title IS NOT DISTINCT FROM a.title                AS titles_match,
       e.start_time AT TIME ZONE 'America/New_York'        AS event_at,
       a.due_date   AT TIME ZONE 'America/New_York'        AS assignment_due,
       e.event_type
FROM public.calendar_events e
JOIN public.assignments a ON a.id = e.assignment_id
JOIN public.courses     c ON c.id = e.course_id
ORDER BY (e.title IS NOT DISTINCT FROM a.title), e.start_time;

SELECT count(*)                                                   AS events_to_delete,
       count(*) FILTER (WHERE e.title IS DISTINCT FROM a.title)   AS titles_disagree,
       count(DISTINCT e.course_id)                                AS across_courses
FROM public.calendar_events e
JOIN public.assignments a ON a.id = e.assignment_id;
