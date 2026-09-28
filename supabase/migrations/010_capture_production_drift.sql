ALTER TABLE public.materials
  ADD COLUMN IF NOT EXISTS type          TEXT,
  ADD COLUMN IF NOT EXISTS source_url    TEXT,
  ADD COLUMN IF NOT EXISTS content       TEXT,
  ADD COLUMN IF NOT EXISTS file_path     TEXT,
  ADD COLUMN IF NOT EXISTS mime_type     TEXT,
  ADD COLUMN IF NOT EXISTS has_analysis  BOOLEAN DEFAULT false;

UPDATE public.materials SET type      = material_type WHERE type      IS NULL AND material_type IS NOT NULL;
UPDATE public.materials SET content   = raw_text      WHERE content   IS NULL AND raw_text      IS NOT NULL;
UPDATE public.materials SET file_path = file_url      WHERE file_path IS NULL AND file_url      IS NOT NULL;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS link TEXT;

UPDATE public.notifications
SET link = '/assignments/' || assignment_id
WHERE link IS NULL AND assignment_id IS NOT NULL;

ALTER TABLE public.calendar_events
  ADD COLUMN IF NOT EXISTS is_all_day       BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS location         TEXT,

  ADD COLUMN IF NOT EXISTS recurrence       JSONB,
  ADD COLUMN IF NOT EXISTS reminder_minutes INTEGER;

UPDATE public.calendar_events SET is_all_day = all_day        WHERE is_all_day IS NULL AND all_day        IS NOT NULL;
UPDATE public.calendar_events SET recurrence = to_jsonb(recurrence_rule) WHERE recurrence IS NULL AND recurrence_rule IS NOT NULL;

ALTER TABLE public.materials ALTER COLUMN material_type SET DEFAULT 'notes';

CREATE OR REPLACE FUNCTION public.sync_material_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN

    NEW.material_type := COALESCE(NEW.type, NEW.material_type, 'notes');
    NEW.type          := COALESCE(NEW.type, NEW.material_type);
    NEW.raw_text      := COALESCE(NEW.raw_text, NEW.content);
    NEW.content       := COALESCE(NEW.content, NEW.raw_text);
    NEW.file_url      := COALESCE(NEW.file_url, NEW.file_path);
    NEW.file_path     := COALESCE(NEW.file_path, NEW.file_url);
  ELSE

    IF NEW.type IS DISTINCT FROM OLD.type THEN
      NEW.material_type := COALESCE(NEW.type, NEW.material_type);
    ELSIF NEW.material_type IS DISTINCT FROM OLD.material_type THEN
      NEW.type := NEW.material_type;
    END IF;

    IF NEW.content IS DISTINCT FROM OLD.content THEN
      NEW.raw_text := NEW.content;
    ELSIF NEW.raw_text IS DISTINCT FROM OLD.raw_text THEN
      NEW.content := NEW.raw_text;
    END IF;

    IF NEW.file_path IS DISTINCT FROM OLD.file_path THEN
      NEW.file_url := NEW.file_path;
    ELSIF NEW.file_url IS DISTINCT FROM OLD.file_url THEN
      NEW.file_path := NEW.file_url;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_material_columns ON public.materials;
CREATE TRIGGER trg_sync_material_columns
  BEFORE INSERT OR UPDATE ON public.materials
  FOR EACH ROW EXECUTE FUNCTION public.sync_material_columns();

CREATE OR REPLACE FUNCTION public.sync_calendar_event_columns()
RETURNS TRIGGER AS $$
BEGIN
  NEW.all_day         := COALESCE(NEW.all_day, NEW.is_all_day, false);
  NEW.is_all_day      := COALESCE(NEW.is_all_day, NEW.all_day, false);
  NEW.recurrence_rule := COALESCE(NEW.recurrence_rule, NEW.recurrence #>> '{}');
  NEW.recurrence      := COALESCE(NEW.recurrence, to_jsonb(NEW.recurrence_rule));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_calendar_event_columns ON public.calendar_events;
CREATE TRIGGER trg_sync_calendar_event_columns
  BEFORE INSERT OR UPDATE ON public.calendar_events
  FOR EACH ROW EXECUTE FUNCTION public.sync_calendar_event_columns();

CREATE OR REPLACE FUNCTION public.sync_work_submission_columns()
RETURNS TRIGGER AS $$
BEGIN
  NEW.file_url     := COALESCE(NEW.file_url, NEW.file_path);
  NEW.file_path    := COALESCE(NEW.file_path, NEW.file_url);
  NEW.is_valid     := COALESCE(NEW.is_valid, NEW.is_validated, false);
  NEW.is_validated := COALESCE(NEW.is_validated, NEW.is_valid, false);
  NEW.submitted_at := COALESCE(NEW.submitted_at, NEW.created_at, NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_work_submission_columns ON public.work_submissions;
CREATE TRIGGER trg_sync_work_submission_columns
  BEFORE INSERT OR UPDATE ON public.work_submissions
  FOR EACH ROW EXECUTE FUNCTION public.sync_work_submission_columns();

COMMENT ON COLUMN public.materials.type IS
  'Deprecated duplicate of material_type. Kept in sync by migration 010; consolidate before public launch.';
COMMENT ON COLUMN public.materials.content IS
  'Deprecated duplicate of raw_text. Kept in sync by migration 010; consolidate before public launch.';
COMMENT ON COLUMN public.materials.file_path IS
  'Deprecated duplicate of file_url. Kept in sync by migration 010; consolidate before public launch.';
