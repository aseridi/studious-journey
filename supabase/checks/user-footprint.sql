WITH target AS (
  SELECT 'ebc6e6db-8b9a-4721-b600-c833f117cbba'::uuid AS uid
)
SELECT 'auth.users'                  AS table_name, count(*) AS rows FROM auth.users, target            WHERE auth.users.id = uid
UNION ALL SELECT 'profiles',            count(*) FROM public.profiles, target            WHERE profiles.id  = uid
UNION ALL SELECT 'courses',             count(*) FROM public.courses, target             WHERE user_id = uid
UNION ALL SELECT 'assignments',         count(*) FROM public.assignments, target         WHERE user_id = uid
UNION ALL SELECT 'materials',           count(*) FROM public.materials, target           WHERE user_id = uid
UNION ALL SELECT 'work_submissions',    count(*) FROM public.work_submissions, target    WHERE user_id = uid
UNION ALL SELECT 'notifications',       count(*) FROM public.notifications, target       WHERE user_id = uid
UNION ALL SELECT 'calendar_events',     count(*) FROM public.calendar_events, target     WHERE user_id = uid
UNION ALL SELECT 'chat_sessions',       count(*) FROM public.chat_sessions, target       WHERE user_id = uid
UNION ALL SELECT 'chat_messages',       count(*) FROM public.chat_messages, target       WHERE user_id = uid
UNION ALL SELECT 'student_context',     count(*) FROM public.student_context, target     WHERE user_id = uid
UNION ALL SELECT 'feedback',            count(*) FROM public.feedback, target            WHERE user_id = uid
UNION ALL SELECT 'ai_interaction_logs', count(*) FROM public.ai_interaction_logs, target WHERE user_id = uid
UNION ALL SELECT 'material_analysis',   count(*) FROM public.material_analysis, target   WHERE user_id = uid
UNION ALL SELECT 'material_embeddings', count(*) FROM public.material_embeddings, target
            WHERE course_id IN (SELECT id FROM public.courses WHERE user_id = uid)

UNION ALL SELECT 'storage: materials', count(*) FILTER (WHERE bucket_id = 'materials')
            FROM storage.objects, target WHERE name LIKE uid::text || '/%'
UNION ALL SELECT 'storage: submissions', count(*) FILTER (WHERE bucket_id = 'submissions')
            FROM storage.objects, target WHERE name LIKE uid::text || '/%'
UNION ALL SELECT 'storage: feedback-screenshots', count(*) FILTER (WHERE bucket_id = 'feedback-screenshots')
            FROM storage.objects, target WHERE name LIKE uid::text || '/%'
ORDER BY 1;
