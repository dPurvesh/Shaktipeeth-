-- 0015_doctor_withdraw_submitted.sql
-- Allows submitting Doctors to withdraw trial applications in 'Pending' and 'Submitted'
-- statuses (matching DoctorApplications.tsx), not only 'Pending Admin Approval' / 'Pending Pharma Acceptance'.

BEGIN;

DROP POLICY IF EXISTS trial_applications_update ON public.trial_applications;
CREATE POLICY trial_applications_update
  ON public.trial_applications
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR (
      (((SELECT auth.jwt()) ->> 'email'::text) IS NOT NULL)
      AND lower(COALESCE(pharma_email, assigned_pharma_email, ''::text)) = lower(((SELECT auth.jwt()) ->> 'email'::text))
      AND status = 'Pending Pharma Acceptance'::text
    )
    OR (
      (((SELECT auth.jwt()) ->> 'email'::text) IS NOT NULL)
      AND lower(COALESCE(doctor_contact, applicant_email, ''::text)) = lower(((SELECT auth.jwt()) ->> 'email'::text))
      AND status = ANY (ARRAY['Pending'::text, 'Submitted'::text, 'Pending Admin Approval'::text, 'Pending Pharma Acceptance'::text])
    )
  )
  WITH CHECK (
    public.is_admin()
    OR (
      (((SELECT auth.jwt()) ->> 'email'::text) IS NOT NULL)
      AND lower(COALESCE(pharma_email, assigned_pharma_email, ''::text)) = lower(((SELECT auth.jwt()) ->> 'email'::text))
      AND status = ANY (ARRAY['Accepted'::text, 'Rejected by Pharma'::text])
    )
    OR (
      (((SELECT auth.jwt()) ->> 'email'::text) IS NOT NULL)
      AND lower(COALESCE(doctor_contact, applicant_email, ''::text)) = lower(((SELECT auth.jwt()) ->> 'email'::text))
      AND status = 'Withdrawn'::text
    )
  );

CREATE OR REPLACE FUNCTION public.enforce_trial_app_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  caller_email text := lower(COALESCE(auth.jwt() ->> 'email', ''));
BEGIN
  IF NOT public.is_admin() AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status IN ('Accepted', 'Rejected by Pharma') THEN
      IF OLD.status <> 'Pending Pharma Acceptance' THEN
        RAISE EXCEPTION 'Application must be Pending Pharma Acceptance before Pharma decision';
      END IF;
      IF lower(COALESCE(OLD.doctor_contact, '')) = caller_email THEN
        RAISE EXCEPTION 'Submitting doctor cannot make Pharma acceptance decision';
      END IF;
    ELSIF NEW.status = 'Withdrawn' THEN
      IF OLD.status NOT IN ('Pending', 'Submitted', 'Pending Admin Approval', 'Pending Pharma Acceptance') THEN
        RAISE EXCEPTION 'Cannot withdraw application in status %', OLD.status;
      END IF;
    ELSE
      RAISE EXCEPTION 'Unauthorized status transition to %', NEW.status;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

COMMIT;
