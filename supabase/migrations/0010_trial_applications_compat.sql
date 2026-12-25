-- Compatibility columns on trial_applications expected by the Admin & Pharma dashboards.
ALTER TABLE public.trial_applications
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS summary text,
  ADD COLUMN IF NOT EXISTS patient_phone text,
  ADD COLUMN IF NOT EXISTS admin_reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS admin_reviewed_by text,
  ADD COLUMN IF NOT EXISTS pharma_reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS pharma_reviewed_by text;

UPDATE public.trial_applications
SET created_at = COALESCE(submitted_at, now())
WHERE created_at IS NULL;

CREATE INDEX IF NOT EXISTS trial_applications_created_at_idx ON public.trial_applications(created_at DESC);
