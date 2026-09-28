DO $guard$
DECLARE
  bad INTEGER;
  applied INTEGER := 0;
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='materials'
                AND column_name='type') THEN
    EXECUTE 'SELECT count(*) FROM public.materials
              WHERE type IS DISTINCT FROM material_type
                 OR content IS DISTINCT FROM raw_text
                 OR file_path IS DISTINCT FROM file_url' INTO bad;
    IF bad > 0 THEN
      RAISE EXCEPTION 'materials: % row(s) disagree across a duplicate pair. '
        'Reconcile them before dropping anything.', bad;
    END IF;
  ELSE
    applied := applied + 1;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='calendar_events'
                AND column_name='all_day') THEN
    EXECUTE 'SELECT count(*) FROM public.calendar_events
              WHERE all_day IS DISTINCT FROM is_all_day' INTO bad;
    IF bad > 0 THEN
      RAISE EXCEPTION 'calendar_events: % row(s) disagree on all_day/is_all_day.', bad;
    END IF;
  ELSE
    applied := applied + 1;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='work_submissions'
                AND column_name='is_validated') THEN
    EXECUTE 'SELECT count(*) FROM public.work_submissions
              WHERE file_path IS DISTINCT FROM file_url
                 OR is_valid  IS DISTINCT FROM is_validated' INTO bad;
    IF bad > 0 THEN
      RAISE EXCEPTION 'work_submissions: % row(s) disagree across a duplicate pair.', bad;
    END IF;
  ELSE
    applied := applied + 1;
  END IF;

  IF applied = 3 THEN
    RAISE NOTICE '017 has already been applied to this database. The duplicate '
      'columns are gone and there is nothing left to compare; the statements '
      'below are all IF EXISTS and will do nothing.';
  ELSIF applied > 0 THEN
    RAISE NOTICE '017 is partially applied here: % of 3 tables already '
      'contracted. Checking the rest.', applied;
  END IF;
END $guard$;

DROP TRIGGER IF EXISTS trg_sync_material_columns        ON public.materials;
DROP TRIGGER IF EXISTS trg_sync_calendar_event_columns  ON public.calendar_events;
DROP TRIGGER IF EXISTS trg_sync_work_submission_columns ON public.work_submissions;

DROP FUNCTION IF EXISTS public.sync_material_columns();
DROP FUNCTION IF EXISTS public.sync_calendar_event_columns();

CREATE OR REPLACE FUNCTION public.sync_work_submission_columns()
RETURNS TRIGGER AS $$
BEGIN
  NEW.submitted_at := COALESCE(NEW.submitted_at, NEW.created_at, NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sync_work_submission_columns
  BEFORE INSERT OR UPDATE ON public.work_submissions
  FOR EACH ROW EXECUTE FUNCTION public.sync_work_submission_columns();

ALTER TABLE public.materials
  DROP COLUMN IF EXISTS type,
  DROP COLUMN IF EXISTS content,
  DROP COLUMN IF EXISTS file_url;

ALTER TABLE public.calendar_events
  DROP COLUMN IF EXISTS all_day,
  DROP COLUMN IF EXISTS recurrence_rule;

ALTER TABLE public.work_submissions
  DROP COLUMN IF EXISTS file_url,
  DROP COLUMN IF EXISTS is_validated;

ALTER TABLE public.materials ALTER COLUMN material_type DROP DEFAULT;

COMMENT ON COLUMN public.materials.material_type IS
  'The kind of material. Canonical since migration 016; the duplicate `type` is gone.';
COMMENT ON COLUMN public.materials.raw_text IS
  'Extracted document text. Canonical since migration 016; the duplicate `content` is gone.';
COMMENT ON COLUMN public.materials.file_path IS
  'Storage object key within the materials bucket. Not a URL - the old `file_url` name was wrong and is gone.';
COMMENT ON COLUMN public.work_submissions.submitted_at IS
  'When the work was submitted. Defaults from created_at; deliberately a separate column, not a duplicate of it.';

SELECT table_name, column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
    (table_name = 'materials'        AND column_name IN ('type','content','file_url')) OR
    (table_name = 'calendar_events'  AND column_name IN ('all_day','recurrence_rule')) OR
    (table_name = 'work_submissions' AND column_name IN ('file_url','is_validated'))
  );
