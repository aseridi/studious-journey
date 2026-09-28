ALTER TABLE public.ai_interaction_logs
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS interaction_type       text,
  ADD COLUMN IF NOT EXISTS model                  text,
  ADD COLUMN IF NOT EXISTS messages               jsonb,
  ADD COLUMN IF NOT EXISTS prompt_text            text,
  ADD COLUMN IF NOT EXISTS temperature            double precision,
  ADD COLUMN IF NOT EXISTS max_tokens             integer,
  ADD COLUMN IF NOT EXISTS response_content       text,
  ADD COLUMN IF NOT EXISTS response_metadata      jsonb,
  ADD COLUMN IF NOT EXISTS duration_ms            integer,
  ADD COLUMN IF NOT EXISTS error                  text,
  ADD COLUMN IF NOT EXISTS context_metadata       jsonb,
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS user_id                uuid;

ALTER TABLE public.assignments
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS course_id              uuid,
  ADD COLUMN IF NOT EXISTS user_id                uuid,
  ADD COLUMN IF NOT EXISTS material_id            uuid,
  ADD COLUMN IF NOT EXISTS title                  text,
  ADD COLUMN IF NOT EXISTS description            text,
  ADD COLUMN IF NOT EXISTS instructions           text,
  ADD COLUMN IF NOT EXISTS due_date               timestamp with time zone,
  ADD COLUMN IF NOT EXISTS start_date             timestamp with time zone,
  ADD COLUMN IF NOT EXISTS status                 text DEFAULT 'not_started'::text,
  ADD COLUMN IF NOT EXISTS work_submitted         boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS work_validated         boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_submission_at     timestamp with time zone,
  ADD COLUMN IF NOT EXISTS priority               text DEFAULT 'medium'::text,
  ADD COLUMN IF NOT EXISTS estimated_hours        numeric(5,2),
  ADD COLUMN IF NOT EXISTS actual_hours           numeric(5,2),
  ADD COLUMN IF NOT EXISTS topics                 text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS requirements           text[],
  ADD COLUMN IF NOT EXISTS notification_active    boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS notification_silenced_until timestamp with time zone,
  ADD COLUMN IF NOT EXISTS last_notification_sent timestamp with time zone,
  ADD COLUMN IF NOT EXISTS notification_count     integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS grade                  text,
  ADD COLUMN IF NOT EXISTS feedback               text,
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS estimated_minutes      integer,
  ADD COLUMN IF NOT EXISTS notes                  text,
  ADD COLUMN IF NOT EXISTS tags                   text[],
  ADD COLUMN IF NOT EXISTS completed_at           timestamp with time zone;

ALTER TABLE public.calendar_events
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS user_id                uuid,
  ADD COLUMN IF NOT EXISTS course_id              uuid,
  ADD COLUMN IF NOT EXISTS assignment_id          uuid,
  ADD COLUMN IF NOT EXISTS title                  text,
  ADD COLUMN IF NOT EXISTS description            text,
  ADD COLUMN IF NOT EXISTS event_type             text,
  ADD COLUMN IF NOT EXISTS start_time             timestamp with time zone,
  ADD COLUMN IF NOT EXISTS end_time               timestamp with time zone,
  ADD COLUMN IF NOT EXISTS all_day                boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_recurring           boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS recurrence_rule        text,
  ADD COLUMN IF NOT EXISTS color                  text,
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS is_all_day             boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS location               text,
  ADD COLUMN IF NOT EXISTS recurrence             jsonb,
  ADD COLUMN IF NOT EXISTS reminder_minutes       integer;

ALTER TABLE public.chat_messages
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS session_id             uuid,
  ADD COLUMN IF NOT EXISTS user_id                uuid,
  ADD COLUMN IF NOT EXISTS role                   text,
  ADD COLUMN IF NOT EXISTS content                text,
  ADD COLUMN IF NOT EXISTS injected_context       jsonb,
  ADD COLUMN IF NOT EXISTS referenced_materials   uuid[] DEFAULT '{}'::uuid[],
  ADD COLUMN IF NOT EXISTS helpful_rating         integer,
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now();

ALTER TABLE public.chat_sessions
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS user_id                uuid,
  ADD COLUMN IF NOT EXISTS course_id              uuid,
  ADD COLUMN IF NOT EXISTS title                  text,
  ADD COLUMN IF NOT EXISTS summary                text,
  ADD COLUMN IF NOT EXISTS topics_discussed       text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at             timestamp with time zone DEFAULT now();

ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS user_id                uuid,
  ADD COLUMN IF NOT EXISTS name                   text,
  ADD COLUMN IF NOT EXISTS code                   text,
  ADD COLUMN IF NOT EXISTS professor              text,
  ADD COLUMN IF NOT EXISTS description            text,
  ADD COLUMN IF NOT EXISTS start_date             date,
  ADD COLUMN IF NOT EXISTS end_date               date,
  ADD COLUMN IF NOT EXISTS schedule               jsonb,
  ADD COLUMN IF NOT EXISTS color                  text DEFAULT '#3B82F6'::text,
  ADD COLUMN IF NOT EXISTS is_active              boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at             timestamp with time zone DEFAULT now();

ALTER TABLE public.feedback
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS user_id                uuid,
  ADD COLUMN IF NOT EXISTS page_url               text,
  ADD COLUMN IF NOT EXISTS category               text DEFAULT 'feedback'::text,
  ADD COLUMN IF NOT EXISTS message                text,
  ADD COLUMN IF NOT EXISTS screenshot_url         text,
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS read_at                timestamp with time zone,
  ADD COLUMN IF NOT EXISTS resolved_at            timestamp with time zone,
  ADD COLUMN IF NOT EXISTS admin_notes            text;

ALTER TABLE public.material_analysis
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS material_id            uuid,
  ADD COLUMN IF NOT EXISTS user_id                uuid,
  ADD COLUMN IF NOT EXISTS key_concepts           jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS flashcards             jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS practice_questions     jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS summary                text,
  ADD COLUMN IF NOT EXISTS structured_content     text,
  ADD COLUMN IF NOT EXISTS analysis_version       character varying(50) DEFAULT '1.0'::character varying,
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at             timestamp with time zone DEFAULT now();

ALTER TABLE public.material_embeddings
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS material_id            uuid,
  ADD COLUMN IF NOT EXISTS course_id              uuid,
  ADD COLUMN IF NOT EXISTS chunk_index            integer,
  ADD COLUMN IF NOT EXISTS chunk_text             text,
  ADD COLUMN IF NOT EXISTS embedding              vector(768),
  ADD COLUMN IF NOT EXISTS topics                 text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now();

ALTER TABLE public.materials
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS course_id              uuid,
  ADD COLUMN IF NOT EXISTS user_id                uuid,
  ADD COLUMN IF NOT EXISTS title                  text,
  ADD COLUMN IF NOT EXISTS description            text,
  ADD COLUMN IF NOT EXISTS material_type          text DEFAULT 'notes'::text,
  ADD COLUMN IF NOT EXISTS original_filename      text,
  ADD COLUMN IF NOT EXISTS file_url               text,
  ADD COLUMN IF NOT EXISTS file_size              integer,
  ADD COLUMN IF NOT EXISTS raw_text               text,
  ADD COLUMN IF NOT EXISTS extracted_topics       text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS extracted_dates        jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS extracted_action_items jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS extracted_requirements text[],
  ADD COLUMN IF NOT EXISTS is_processed           boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS processing_error       text,
  ADD COLUMN IF NOT EXISTS source_text            text,
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS has_analysis           boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS type                   text,
  ADD COLUMN IF NOT EXISTS source_url             text,
  ADD COLUMN IF NOT EXISTS content                text,
  ADD COLUMN IF NOT EXISTS file_path              text,
  ADD COLUMN IF NOT EXISTS mime_type              text;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS user_id                uuid,
  ADD COLUMN IF NOT EXISTS assignment_id          uuid,
  ADD COLUMN IF NOT EXISTS title                  text,
  ADD COLUMN IF NOT EXISTS message                text,
  ADD COLUMN IF NOT EXISTS notification_type      text,
  ADD COLUMN IF NOT EXISTS channel                text,
  ADD COLUMN IF NOT EXISTS scheduled_for          timestamp with time zone,
  ADD COLUMN IF NOT EXISTS sent_at                timestamp with time zone,
  ADD COLUMN IF NOT EXISTS is_sent                boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_read                boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_dismissed           boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS escalation_level       integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS days_until_due         integer,
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS read_at                timestamp with time zone,
  ADD COLUMN IF NOT EXISTS link                   text,
  ADD COLUMN IF NOT EXISTS send_attempts          integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_error             text,
  ADD COLUMN IF NOT EXISTS last_attempt_at        timestamp with time zone;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS id                     uuid,
  ADD COLUMN IF NOT EXISTS email                  text,
  ADD COLUMN IF NOT EXISTS full_name              text,
  ADD COLUMN IF NOT EXISTS semester_start_date    date,
  ADD COLUMN IF NOT EXISTS current_semester       text,
  ADD COLUMN IF NOT EXISTS timezone               text DEFAULT 'America/New_York'::text,
  ADD COLUMN IF NOT EXISTS notification_email     text,
  ADD COLUMN IF NOT EXISTS notification_preferences jsonb DEFAULT '{"email_enabled": true, "browser_enabled": true, "quiet_hours_end": "08:00", "quiet_hours_start": "22:00", "reminder_days_before": [14, 8, 5, 3, 1]}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at             timestamp with time zone DEFAULT now();

ALTER TABLE public.student_context
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS user_id                uuid,
  ADD COLUMN IF NOT EXISTS course_id              uuid,
  ADD COLUMN IF NOT EXISTS current_week           integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS struggle_areas         text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS strength_areas         text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS learning_style         text,
  ADD COLUMN IF NOT EXISTS preferred_explanation_depth text DEFAULT 'detailed'::text,
  ADD COLUMN IF NOT EXISTS recent_topics_studied  text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS last_study_session     timestamp with time zone,
  ADD COLUMN IF NOT EXISTS total_study_hours      numeric(10,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS instructor_notes       text,
  ADD COLUMN IF NOT EXISTS personal_goals         text[],
  ADD COLUMN IF NOT EXISTS context_summary        text,
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at             timestamp with time zone DEFAULT now();

ALTER TABLE public.work_submissions
  ADD COLUMN IF NOT EXISTS id                     uuid DEFAULT uuid_generate_v4(),
  ADD COLUMN IF NOT EXISTS assignment_id          uuid,
  ADD COLUMN IF NOT EXISTS user_id                uuid,
  ADD COLUMN IF NOT EXISTS submission_type        text,
  ADD COLUMN IF NOT EXISTS content                text,
  ADD COLUMN IF NOT EXISTS file_url               text,
  ADD COLUMN IF NOT EXISTS file_name              text,
  ADD COLUMN IF NOT EXISTS is_validated           boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS validation_score       numeric(3,2),
  ADD COLUMN IF NOT EXISTS validation_feedback    text,
  ADD COLUMN IF NOT EXISTS validation_timestamp   timestamp with time zone,
  ADD COLUMN IF NOT EXISTS silenced_notifications boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS word_count             integer,
  ADD COLUMN IF NOT EXISTS line_count             integer,
  ADD COLUMN IF NOT EXISTS created_at             timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS file_path              text,
  ADD COLUMN IF NOT EXISTS submitted_at           timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS is_valid               boolean DEFAULT false;

UPDATE public.assignments
SET estimated_minutes = ROUND(estimated_hours * 60)::INTEGER
WHERE estimated_hours IS NOT NULL AND estimated_minutes IS NULL;

UPDATE public.work_submissions SET file_path    = file_url     WHERE file_path    IS NULL AND file_url     IS NOT NULL;
UPDATE public.work_submissions SET is_valid     = is_validated WHERE is_valid     IS NULL AND is_validated IS NOT NULL;
UPDATE public.work_submissions SET submitted_at = created_at   WHERE submitted_at IS NULL AND created_at   IS NOT NULL;

SELECT 'submissions with a file but no file_path' AS check, count(*) AS rows
FROM public.work_submissions WHERE file_url IS NOT NULL AND file_path IS NULL
UNION ALL
SELECT 'submissions with no submitted_at', count(*)
FROM public.work_submissions WHERE submitted_at IS NULL;
