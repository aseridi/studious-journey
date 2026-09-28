ALTER TABLE public.assignments
ADD COLUMN IF NOT EXISTS estimated_minutes INTEGER;

ALTER TABLE public.assignments
ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE public.assignments
ADD COLUMN IF NOT EXISTS tags TEXT[];

ALTER TABLE public.assignments
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

UPDATE public.assignments
SET estimated_minutes = ROUND(estimated_hours * 60)::INTEGER
WHERE estimated_hours IS NOT NULL AND estimated_minutes IS NULL;

ALTER TABLE public.work_submissions
ADD COLUMN IF NOT EXISTS file_path TEXT;

ALTER TABLE public.work_submissions
ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.work_submissions
ADD COLUMN IF NOT EXISTS is_valid BOOLEAN DEFAULT false;

UPDATE public.work_submissions
SET file_path = file_url
WHERE file_url IS NOT NULL AND file_path IS NULL;

UPDATE public.work_submissions
SET is_valid = is_validated
WHERE is_valid IS NULL;

UPDATE public.work_submissions
SET submitted_at = created_at
WHERE submitted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_assignments_completed_at
ON public.assignments(completed_at)
WHERE completed_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_assignments_tags
ON public.assignments USING GIN(tags)
WHERE tags IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_work_submissions_submitted_at
ON public.work_submissions(submitted_at);

COMMENT ON COLUMN public.assignments.estimated_minutes IS
'Estimated time to complete in minutes (preferred over estimated_hours)';

COMMENT ON COLUMN public.assignments.notes IS
'Additional notes or instructions for the assignment';

COMMENT ON COLUMN public.assignments.tags IS
'Array of tags for categorizing assignments';

COMMENT ON COLUMN public.assignments.completed_at IS
'Timestamp when the assignment was marked as completed';

COMMENT ON COLUMN public.work_submissions.file_path IS
'Path to uploaded file in storage (preferred over file_url)';

COMMENT ON COLUMN public.work_submissions.submitted_at IS
'Timestamp when the submission was created';

COMMENT ON COLUMN public.work_submissions.is_valid IS
'Whether the submission is valid (simplified flag alongside is_validated)';
