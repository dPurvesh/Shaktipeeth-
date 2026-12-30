-- 0020_pharma_cro_workflows.sql
-- 1. Links trials to pharma_drugs via nullable drug_id FK (with partial covering index + backfill)
--    so "Propose as Public Trial" doesn't rely on brittle exact-title string matching.
-- 2. Updates pharma_trial_applications_view per product decision 1a:
--    - Exposes real patient_name (with patient_registrations fallback)
--    - Exposes hospital_name (with doctor_verifications fallback)
--    - Keeps patient_phone NULL (private)
--    - Preserves full clinical eligibility fields for Pending Pharma Acceptance review
--    - Strictly scoped to Admin or owning Pharma email, zero anon access.

BEGIN;

ALTER TABLE public.trial_applications
  ALTER COLUMN consent_note SET DEFAULT 'Submitted with patient consent.';

ALTER TABLE public.trials
  ADD COLUMN IF NOT EXISTS drug_id uuid REFERENCES public.pharma_drugs(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS trials_drug_id_idx
  ON public.trials (drug_id)
  WHERE drug_id IS NOT NULL;

UPDATE public.trials t
SET drug_id = d.id
FROM public.pharma_drugs d
WHERE t.drug_id IS NULL
  AND LOWER(TRIM(t.title)) = LOWER(TRIM(d.drug_name))
  AND LOWER(COALESCE(t.proposer_email, '')) = LOWER(COALESCE(d.pharma_email, ''));

DROP VIEW IF EXISTS public.pharma_trial_applications_view;

CREATE VIEW public.pharma_trial_applications_view AS
SELECT
  ta.id,
  ta.trial_id,
  ta.trial_title,
  ta.patient_email,
  COALESCE(
    NULLIF(TRIM(ta.patient_name), ''),
    NULLIF(TRIM(pr.name), ''),
    ta.patient_email
  ) AS patient_name,
  NULL::text AS patient_phone,
  ta.doctor_name,
  ta.doctor_contact,
  COALESCE(
    NULLIF(TRIM(ta.hospital_name), ''),
    NULLIF(TRIM(dv.hospital_name), ''),
    'Not specified'
  ) AS hospital_name,
  ta.applicant_email,
  ta.pharma_email,
  ta.assigned_pharma_email,
  ta.age,
  ta.gender,
  ta.cancer_type,
  ta.cancer_stage,
  ta.biomarkers,
  ta.prior_treatments,
  ta.performance_status,
  ta.summary,
  ta.status,
  ta.rejection_reason,
  ta.admin_reviewed_at,
  ta.admin_reviewed_by,
  ta.pharma_reviewed_at,
  ta.pharma_reviewed_by,
  ta.created_at
FROM public.trial_applications ta
LEFT JOIN LATERAL (
  SELECT pr_inner.name
  FROM public.patient_registrations pr_inner
  WHERE LOWER(pr_inner.email) = LOWER(ta.patient_email)
  ORDER BY pr_inner.created_at DESC NULLS LAST
  LIMIT 1
) pr ON TRUE
LEFT JOIN LATERAL (
  SELECT dv_inner.hospital_name
  FROM public.doctor_verifications dv_inner
  WHERE LOWER(dv_inner.email) = LOWER(COALESCE(NULLIF(TRIM(ta.doctor_contact), ''), ta.applicant_email, ''))
  ORDER BY dv_inner.created_at DESC NULLS LAST
  LIMIT 1
) dv ON TRUE
WHERE public.is_admin()
  OR (
    LOWER(COALESCE(ta.pharma_email, ta.assigned_pharma_email, '')) =
      LOWER(COALESCE(((SELECT auth.jwt()) ->> 'email'::text), ''))
    AND ta.status = ANY (ARRAY[
      'Pending Pharma Acceptance'::text,
      'Accepted'::text,
      'Rejected by Pharma'::text,
      'Rejected'::text,
      'Withdrawn'::text
    ])
  );

REVOKE ALL ON public.pharma_trial_applications_view FROM PUBLIC, anon;
GRANT SELECT ON public.pharma_trial_applications_view TO authenticated;

-- Fix silent 0-row UPDATE when Pharma approves/declines in trial_applications:
-- Postgres UPDATE RLS requires a matching SELECT policy on the base table.
DROP POLICY IF EXISTS trial_applications_select ON public.trial_applications;
CREATE POLICY trial_applications_select
  ON public.trial_applications
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR (((SELECT auth.uid()) IS NOT NULL) AND ((SELECT auth.uid()) = user_id))
    OR (
      (((SELECT auth.jwt()) ->> 'email'::text) IS NOT NULL)
      AND (
        lower(COALESCE(patient_email, ''::text)) = lower(((SELECT auth.jwt()) ->> 'email'::text))
        OR lower(COALESCE(applicant_email, ''::text)) = lower(((SELECT auth.jwt()) ->> 'email'::text))
        OR lower(COALESCE(doctor_contact, ''::text)) = lower(((SELECT auth.jwt()) ->> 'email'::text))
        OR (
          lower(COALESCE(pharma_email, assigned_pharma_email, ''::text)) = lower(((SELECT auth.jwt()) ->> 'email'::text))
          AND status = ANY (ARRAY[
            'Pending Pharma Acceptance'::text,
            'Accepted'::text,
            'Rejected by Pharma'::text,
            'Rejected'::text,
            'Withdrawn'::text
          ])
        )
      )
    )
  );

COMMIT;
