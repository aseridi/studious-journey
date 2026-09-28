UPDATE public.calendar_events
SET all_day = TRUE, is_all_day = TRUE
WHERE (all_day OR is_all_day) AND NOT (all_day AND is_all_day);

CREATE OR REPLACE FUNCTION public.sync_calendar_event_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN

    NEW.all_day    := COALESCE(NEW.all_day, FALSE) OR COALESCE(NEW.is_all_day, FALSE);
    NEW.is_all_day := NEW.all_day;
  ELSE

    IF NEW.all_day IS DISTINCT FROM OLD.all_day THEN
      NEW.is_all_day := NEW.all_day;
    ELSIF NEW.is_all_day IS DISTINCT FROM OLD.is_all_day THEN
      NEW.all_day := NEW.is_all_day;
    END IF;
  END IF;

  NEW.recurrence_rule := COALESCE(NEW.recurrence_rule, NEW.recurrence #>> '{}');
  NEW.recurrence      := COALESCE(NEW.recurrence, to_jsonb(NEW.recurrence_rule));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_calendar_event_columns ON public.calendar_events;
CREATE TRIGGER trg_sync_calendar_event_columns
  BEFORE INSERT OR UPDATE ON public.calendar_events
  FOR EACH ROW EXECUTE FUNCTION public.sync_calendar_event_columns();

UPDATE public.work_submissions
SET is_valid = TRUE, is_validated = TRUE
WHERE (is_valid OR is_validated) AND NOT (is_valid AND is_validated);

CREATE OR REPLACE FUNCTION public.sync_work_submission_columns()
RETURNS TRIGGER AS $$
BEGIN
  NEW.file_url  := COALESCE(NEW.file_url, NEW.file_path);
  NEW.file_path := COALESCE(NEW.file_path, NEW.file_url);

  IF TG_OP = 'INSERT' THEN
    NEW.is_valid     := COALESCE(NEW.is_valid, FALSE) OR COALESCE(NEW.is_validated, FALSE);
    NEW.is_validated := NEW.is_valid;
  ELSE
    IF NEW.is_valid IS DISTINCT FROM OLD.is_valid THEN
      NEW.is_validated := NEW.is_valid;
    ELSIF NEW.is_validated IS DISTINCT FROM OLD.is_validated THEN
      NEW.is_valid := NEW.is_validated;
    END IF;
  END IF;

  NEW.submitted_at := COALESCE(NEW.submitted_at, NEW.created_at, NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_work_submission_columns ON public.work_submissions;
CREATE TRIGGER trg_sync_work_submission_columns
  BEFORE INSERT OR UPDATE ON public.work_submissions
  FOR EACH ROW EXECUTE FUNCTION public.sync_work_submission_columns();

SELECT 'calendar_events disagreeing' AS check, count(*) AS rows
FROM public.calendar_events WHERE all_day IS DISTINCT FROM is_all_day
UNION ALL
SELECT 'work_submissions disagreeing', count(*)
FROM public.work_submissions WHERE is_valid IS DISTINCT FROM is_validated;
