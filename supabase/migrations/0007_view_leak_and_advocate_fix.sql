-- ==============================================================================
-- MIGRATION 0007: FIX PHARMA VIEW LEAK, ADVOCATE SELF-CONNECTION & PURGE TEST ROWS
-- ==============================================================================

-- 1. Close Pharma View Leak (Add WHERE filter for assigned sponsor / admin)
CREATE OR REPLACE VIEW public.pharma_trial_applications_view WITH (security_invoker = false) AS
SELECT 
  id, 
  trial_id, 
  trial_title, 
  patient_email,
  'Confidential'::text AS patient_name, 
  NULL::text AS patient_phone,
  doctor_name, 
  doctor_contact, 
  applicant_email, 
  pharma_email, 
  assigned_pharma_email,
  age, 
  gender, 
  cancer_type, 
  cancer_stage, 
  biomarkers, 
  prior_treatments,
  performance_status, 
  summary, 
  status, 
  rejection_reason,
  admin_reviewed_at, 
  admin_reviewed_by, 
  pharma_reviewed_at, 
  pharma_reviewed_by, 
  created_at
FROM public.trial_applications
WHERE public.is_admin()
   OR ( 
     lower(coalesce(pharma_email, assigned_pharma_email, '')) = lower(coalesce(auth.jwt()->>'email',''))
     AND status IN ('Pending Pharma Acceptance', 'Accepted', 'Rejected by Pharma', 'Rejected') 
   );

REVOKE ALL ON public.pharma_trial_applications_view FROM PUBLIC, anon;
GRANT SELECT ON public.pharma_trial_applications_view TO authenticated;


-- 2. Stop Advocates Linking Themselves to Patients (Only Patient can initiate)
DROP POLICY IF EXISTS "Involved parties can insert advocate connections" ON public.patient_advocate_connections;
CREATE POLICY "Involved parties can insert advocate connections"
ON public.patient_advocate_connections FOR INSERT
WITH CHECK (
  public.is_admin() 
  OR (
    auth.jwt()->>'email' IS NOT NULL
    AND coalesce(status, 'Pending') = 'Pending'
    AND lower(patient_email) = lower(auth.jwt()->>'email')
  )
);


-- 3. Purge E2E Test Rows from trial_applications
DELETE FROM public.trial_applications 
WHERE patient_email ILIKE '%test%' 
   OR pharma_email ILIKE '%test%' 
   OR trial_title ILIKE 'E2E_TEST_%';
