SELECT
    schemaname,
    tablename,
    rowsecurity AS "RLS Enabled"
FROM pg_tables
WHERE schemaname = 'public'
    AND tablename IN (
        'profiles', 'courses', 'student_context', 'materials',
        'material_embeddings', 'assignments', 'work_submissions',
        'calendar_events', 'notifications', 'chat_sessions', 'chat_messages'
    )
ORDER BY tablename;

SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

SELECT
    'courses' as table_name,
    COUNT(*) as total_rows,
    COUNT(DISTINCT user_id) as unique_users
FROM public.courses
UNION ALL
SELECT
    'assignments',
    COUNT(*),
    COUNT(DISTINCT user_id)
FROM public.assignments
UNION ALL
SELECT
    'student_context',
    COUNT(*),
    COUNT(DISTINCT user_id)
FROM public.student_context;
