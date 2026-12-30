-- 0022_pharma_active_research_fix.sql
-- 1. Rebuilds cro_pharma_collaboration_details to include the missing columns that
--    left Pharma's Active Research & Inbound Requests (and CRO's Active Collaborations
--    & Bid History) blank: proposed_budget, number_of_doctors, assigned_doctors,
--    cro_company_name, pharma_company_name, accepted_doctor_count, pending_doctor_count.
--    Strictly scoped to Admin, owning Pharma, or owning CRO (zero anon access).
-- 2. Deletes the single leftover synthetic test bid (test@cro.com -> test@pharma.com).

BEGIN;

DROP VIEW IF EXISTS public.cro_pharma_collaboration_details;

CREATE VIEW public.cro_pharma_collaboration_details AS
SELECT
  c.id,
  c.drug_id,
  c.pharma_email,
  c.cro_email,
  c.initiated_by,
  COALESCE(c.message, c.proposal_notes) AS message,
  COALESCE(c.proposal_notes, c.message) AS proposal_notes,
  c.status,
  c.created_at,
  c.number_of_doctors,
  c.proposed_budget,
  c.assigned_doctors,
  d.drug_name,
  d.target_indication,
  d.phase,
  d.company_name,
  d.therapeutic_area,
  COALESCE(NULLIF(TRIM(cv.company_name), ''), NULLIF(TRIM(cv.contact_name), ''), c.cro_email) AS cro_company_name,
  COALESCE(NULLIF(TRIM(d.company_name), ''), NULLIF(TRIM(pv.company_name), ''), c.pharma_email) AS pharma_company_name,
  COALESCE(stats.accepted_count, 0)::int AS accepted_doctor_count,
  COALESCE(stats.pending_count, 0)::int AS pending_doctor_count
FROM public.cro_pharma_collaborations c
LEFT JOIN public.pharma_drugs d ON c.drug_id = d.id
LEFT JOIN LATERAL (
  SELECT cv_in.company_name, cv_in.contact_name
  FROM public.cro_verifications cv_in
  WHERE lower(cv_in.email) = lower(c.cro_email)
  ORDER BY cv_in.created_at DESC NULLS LAST
  LIMIT 1
) cv ON TRUE
LEFT JOIN LATERAL (
  SELECT pv_in.company_name
  FROM public.pharma_verifications pv_in
  WHERE lower(pv_in.email) = lower(c.pharma_email)
  ORDER BY pv_in.created_at DESC NULLS LAST
  LIMIT 1
) pv ON TRUE
LEFT JOIN LATERAL (
  SELECT
    COUNT(*) FILTER (WHERE ra.status = 'Accepted') AS accepted_count,
    COUNT(*) FILTER (WHERE ra.status = 'Pending') AS pending_count
  FROM public.cro_research_applications ra
  WHERE ra.collaboration_id = c.id
) stats ON TRUE
WHERE public.is_admin()
  OR lower(c.pharma_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'::text), ''))
  OR lower(c.cro_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'::text), ''));

REVOKE ALL ON public.cro_pharma_collaboration_details FROM PUBLIC, anon;
GRANT SELECT ON public.cro_pharma_collaboration_details TO authenticated;

-- Remove the single leftover synthetic test bid on GNM-1102
DELETE FROM public.cro_pharma_collaborations
WHERE id = '3be52a46-47c6-4751-b956-b42a6fec2949'
  AND lower(cro_email) = 'test@cro.com'
  AND lower(pharma_email) = 'test@pharma.com';

COMMIT;
