-- Trial application approval workflow compatibility and audit fields.
-- Run once in Supabase Dashboard → SQL Editor. Safe to run again.

ALTER TABLE public.trial_applications
  ADD COLUMN IF NOT EXISTS patient_name text,
  ADD COLUMN IF NOT EXISTS patient_phone text,
  ADD COLUMN IF NOT EXISTS doctor_name text,
  ADD COLUMN IF NOT EXISTS doctor_contact text,
  ADD COLUMN IF NOT EXISTS summary text,
  ADD COLUMN IF NOT EXISTS applicant_type text,
  ADD COLUMN IF NOT EXISTS applicant_email text,
  ADD COLUMN IF NOT EXISTS pharma_email text,
  ADD COLUMN IF NOT EXISTS age text,
  ADD COLUMN IF NOT EXISTS gender text,
  ADD COLUMN IF NOT EXISTS cancer_type text,
  ADD COLUMN IF NOT EXISTS cancer_stage text,
  ADD COLUMN IF NOT EXISTS biomarkers text,
  ADD COLUMN IF NOT EXISTS prior_treatments text,
  ADD COLUMN IF NOT EXISTS performance_status text,
  ADD COLUMN IF NOT EXISTS medical_history_doc text,
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS admin_reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS admin_reviewed_by text,
  ADD COLUMN IF NOT EXISTS pharma_reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS pharma_reviewed_by text;

-- Early versions of the schema limited status to three values. Remove only
-- status-related check constraints, then add the full workflow constraint.
DO $$
DECLARE
  constraint_name text;
BEGIN
  FOR constraint_name IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.trial_applications'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.trial_applications DROP CONSTRAINT %I', constraint_name);
  END LOOP;
END;
$$;

-- Preserve applications created before the status was renamed to clarify that
-- Pharma provides formal acceptance after the final Admin clinical decision.
UPDATE public.trial_applications
SET status = 'Pending Pharma Acceptance'
WHERE status = 'Pending Pharma Approval';

ALTER TABLE public.trial_applications
  ADD CONSTRAINT trial_applications_workflow_status_check
  CHECK (status IN (
    'Submitted',
    'Pending',
    'Under Review',
    'Matched',
    'Pending Admin Approval',
    'Pending Pharma Acceptance',
    'Accepted',
    'Rejected',
    'Rejected by Admin',
    'Rejected by Pharma',
    'Withdrawn',
    'Enrolled'
  ));

CREATE INDEX IF NOT EXISTS trial_applications_status_idx
  ON public.trial_applications (status);

CREATE INDEX IF NOT EXISTS trial_applications_pharma_status_idx
  ON public.trial_applications (pharma_email, status);
