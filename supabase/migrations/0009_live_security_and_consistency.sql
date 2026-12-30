-- ==============================================================================
-- MIGRATION 0009: Live Security Lockdown, Policy Deduplication & Consistency
-- Target: SHAKTIPEETH 1.0 (mxauxqzrhsxonaxuhhld)
-- Fixes verified live findings: L-1, L-2, L-3, L-4, L-5, L-6, L-7, P0-2, P0-3, P2-4
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. VIEWS: Lock down anonymous access, revoke write privileges, fix status filter
-- ------------------------------------------------------------------------------

-- L-1: stakeholder_verifications & cro_pharma_collaboration_details previously
-- ran with security_invoker = false, no WHERE clause, and ALL grants to anon.
CREATE OR REPLACE VIEW public.cro_pharma_collaboration_details
WITH (security_invoker = true) AS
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
  d.drug_name,
  d.target_indication,
  d.phase,
  d.company_name,
  d.therapeutic_area
FROM public.cro_pharma_collaborations c
LEFT JOIN public.pharma_drugs d ON c.drug_id = d.id;

CREATE OR REPLACE VIEW public.stakeholder_verifications
WITH (security_invoker = true) AS
SELECT
  doctor_verifications.id,
  doctor_verifications.doctor_name AS full_name,
  doctor_verifications.hospital_name AS organization,
  doctor_verifications.email,
  'Doctor'::text AS role_type,
  doctor_verifications.status,
  doctor_verifications.created_at
FROM public.doctor_verifications
UNION ALL
SELECT
  pharma_verifications.id,
  COALESCE(pharma_verifications.contact_person, pharma_verifications.contact_name, pharma_verifications.company_name) AS full_name,
  pharma_verifications.company_name AS organization,
  pharma_verifications.email,
  'Pharma'::text AS role_type,
  pharma_verifications.status,
  pharma_verifications.created_at
FROM public.pharma_verifications
UNION ALL
SELECT
  cro_verifications.id,
  COALESCE(cro_verifications.contact_person, cro_verifications.contact_name, cro_verifications.company_name) AS full_name,
  cro_verifications.company_name AS organization,
  cro_verifications.email,
  'CRO'::text AS role_type,
  cro_verifications.status,
  cro_verifications.created_at
FROM public.cro_verifications
UNION ALL
SELECT
  patient_advocate_verifications.id,
  patient_advocate_verifications.advocate_name AS full_name,
  patient_advocate_verifications.organization,
  patient_advocate_verifications.email,
  'Advocate'::text AS role_type,
  patient_advocate_verifications.status,
  patient_advocate_verifications.created_at
FROM public.patient_advocate_verifications;

-- P2-4: Live patient_advocate_connections contains both 'Accepted' (3) and 'Approved' (2).
CREATE OR REPLACE VIEW public.patient_connected_advocates_view
WITH (security_invoker = false) AS
SELECT
  pac.id AS connection_id,
  pac.patient_email,
  pac.advocate_email,
  pac.status AS connection_status,
  pav.advocate_name,
  pav.organization,
  pav.city,
  pav.state
FROM public.patient_advocate_connections pac
JOIN public.patient_advocate_verifications pav ON lower(pac.advocate_email) = lower(pav.email)
WHERE pac.status IN ('Accepted', 'Approved')
  AND (
    public.is_admin()
    OR lower(pac.patient_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  );

-- L-4: Strip ALL over-granted privileges (INSERT/UPDATE/DELETE/TRUNCATE/TRIGGER/REFERENCES)
-- and anon access from ALL 7 public views; grant SELECT strictly to authenticated.
REVOKE ALL ON public.stakeholder_verifications FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.stakeholder_verifications TO authenticated;

REVOKE ALL ON public.cro_pharma_collaboration_details FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.cro_pharma_collaboration_details TO authenticated;

REVOKE ALL ON public.doctor_research_opportunities FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.doctor_research_opportunities TO authenticated;

REVOKE ALL ON public.patient_connected_advocates_view FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.patient_connected_advocates_view TO authenticated;

REVOKE ALL ON public.patient_connected_doctors_view FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.patient_connected_doctors_view TO authenticated;

REVOKE ALL ON public.pharma_trial_applications_view FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.pharma_trial_applications_view TO authenticated;

REVOKE ALL ON public.public_verified_directory_view FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_verified_directory_view TO authenticated;

-- ------------------------------------------------------------------------------
-- 2. STORAGE: Remove wide-open legacy policies on private `documents` bucket
-- ------------------------------------------------------------------------------

DROP POLICY IF EXISTS "Public Upload Documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Update Documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated downloads" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can read documents" ON storage.objects;
DROP POLICY IF EXISTS "Scoped document read access" ON storage.objects;

-- Folder-scoped SELECT: admin, file owner, connected approved doctor reading
-- their connected patient's folder, or patient/doctor reading a trial attachment.
CREATE POLICY "Scoped document read access"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents'
  AND (
    public.is_admin()
    OR (storage.foldername(name))[1] = (SELECT auth.uid())::text
    OR EXISTS (
      SELECT 1
      FROM public.patient_profiles pp
      JOIN public.patient_doctor_connections pdc
        ON lower(pdc.patient_email) = lower(pp.email)
      JOIN public.doctor_verifications dv
        ON lower(dv.email) = lower(pdc.doctor_email)
      WHERE pp.user_id::text = (storage.foldername(storage.objects.name))[1]
        AND pdc.status = 'Approved'
        AND dv.status = 'Approved'
        AND lower(pdc.doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
    )
    OR EXISTS (
      SELECT 1
      FROM public.trial_applications ta
      WHERE (ta.medical_history_doc = storage.objects.name OR ta.medical_doc_url = storage.objects.name)
        AND (
          lower(COALESCE(ta.patient_email, '')) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
          OR lower(COALESCE(ta.doctor_contact, ta.applicant_email, '')) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
        )
    )
  )
);

-- ------------------------------------------------------------------------------
-- 3. VERIFICATION TABLES: Drop orphaned 0002 policies bypassing 0008 lockdown
-- ------------------------------------------------------------------------------

DROP POLICY IF EXISTS "Authenticated users can view approved CRO verifications" ON public.cro_verifications;
DROP POLICY IF EXISTS "Authenticated users can view approved Pharma verifications" ON public.pharma_verifications;
DROP POLICY IF EXISTS "Anyone can submit pharma verifications" ON public.pharma_verifications;

-- ------------------------------------------------------------------------------
-- 4. AUDIT LOGS: Remove spoofable direct INSERT & redundant deny-all SELECT
-- ------------------------------------------------------------------------------

DROP POLICY IF EXISTS "Authenticated users can insert audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Public cannot read audit logs" ON public.audit_logs;

-- ------------------------------------------------------------------------------
-- 5. DUPLICATE WITH CHECK (true) PUBLIC INSERT POLICIES
-- ------------------------------------------------------------------------------

DROP POLICY IF EXISTS "Public can submit contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Public can submit membership application" ON public.membership_applications;
DROP POLICY IF EXISTS "Public can register with consent" ON public.patient_registrations;
DROP POLICY IF EXISTS "Stakeholders can submit trial proposals" ON public.stakeholder_trial_proposals;

-- ------------------------------------------------------------------------------
-- 6. WORKFLOW STATE-TRANSITION GUARDS
-- ------------------------------------------------------------------------------

DROP POLICY IF EXISTS "Pharma can update assigned applications" ON public.trial_applications;
CREATE POLICY "Pharma can update assigned applications"
ON public.trial_applications FOR UPDATE
TO authenticated
USING (
  (SELECT auth.jwt() ->> 'email') IS NOT NULL
  AND lower(COALESCE(pharma_email, assigned_pharma_email, '')) = lower((SELECT auth.jwt() ->> 'email'))
  AND status = 'Pending Pharma Acceptance'
)
WITH CHECK (
  (SELECT auth.jwt() ->> 'email') IS NOT NULL
  AND lower(COALESCE(pharma_email, assigned_pharma_email, '')) = lower((SELECT auth.jwt() ->> 'email'))
  AND status IN ('Accepted', 'Rejected by Pharma')
);

DROP POLICY IF EXISTS "Doctors can update their submitted applications" ON public.trial_applications;
CREATE POLICY "Doctors can update their submitted applications"
ON public.trial_applications FOR UPDATE
TO authenticated
USING (
  (SELECT auth.jwt() ->> 'email') IS NOT NULL
  AND lower(COALESCE(doctor_contact, applicant_email, '')) = lower((SELECT auth.jwt() ->> 'email'))
  AND status IN ('Pending Admin Approval', 'Pending Pharma Acceptance')
)
WITH CHECK (
  (SELECT auth.jwt() ->> 'email') IS NOT NULL
  AND lower(COALESCE(doctor_contact, applicant_email, '')) = lower((SELECT auth.jwt() ->> 'email'))
  AND status = 'Withdrawn'
);

DROP POLICY IF EXISTS "Doctors and patients update connections" ON public.patient_doctor_connections;
CREATE POLICY "Doctors and patients update connections"
ON public.patient_doctor_connections FOR UPDATE
TO authenticated
USING (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND (
      (
        lower(doctor_email) = lower((SELECT auth.jwt() ->> 'email'))
        AND status IN ('Pending', 'Approved')
      )
      OR (
        lower(patient_email) = lower((SELECT auth.jwt() ->> 'email'))
        AND status IN ('Pending', 'Approved')
      )
    )
  )
)
WITH CHECK (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND (
      (
        lower(doctor_email) = lower((SELECT auth.jwt() ->> 'email'))
        AND EXISTS (
          SELECT 1 FROM public.doctor_verifications dv
          WHERE lower(dv.email) = lower((SELECT auth.jwt() ->> 'email'))
            AND dv.status = 'Approved'
        )
        AND status IN ('Approved', 'Rejected', 'Disconnected')
      )
      OR (
        lower(patient_email) = lower((SELECT auth.jwt() ->> 'email'))
        AND status = 'Disconnected'
      )
    )
  )
);

-- ------------------------------------------------------------------------------
-- 7. FUNCTIONS: Pin search_path = public, pg_temp & revoke unneeded EXECUTE
-- ------------------------------------------------------------------------------

ALTER FUNCTION public.is_admin() SET search_path = public, pg_temp;
ALTER FUNCTION public.check_pharma_cro_request(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_cro_policies() SET search_path = public, pg_temp;
ALTER FUNCTION public.limit_published_news_items() SET search_path = public, pg_temp;
ALTER FUNCTION public.set_patient_profile_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.touch_consortium_event() SET search_path = public, pg_temp;
ALTER FUNCTION public.enforce_audit_log_actor() SET search_path = public, pg_temp;
ALTER FUNCTION public.lock_adv_conn_identity() SET search_path = public, pg_temp;
ALTER FUNCTION public.lock_patient_consent_identity() SET search_path = public, pg_temp;
ALTER FUNCTION public.log_audit_event(text, text, jsonb) SET search_path = public, pg_temp;
ALTER FUNCTION public.notify_doctors_on_collaboration_accepted() SET search_path = public, pg_temp;
ALTER FUNCTION public.patient_has_advocate_connection(text) SET search_path = public, pg_temp;
ALTER FUNCTION public.patient_has_doctor_connection(text) SET search_path = public, pg_temp;

-- Revoke direct RPC access from PUBLIC, anon, authenticated on trigger/internal functions
REVOKE EXECUTE ON FUNCTION public.enforce_audit_log_actor() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_connection_pending() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_stakeholder_verification_pending() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_trial_application_initial_status() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.lock_adv_conn_identity() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.lock_connection_identity() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.lock_patient_consent_identity() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.lock_stakeholder_verification_status() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.lock_trial_application_identity() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.check_pharma_drug_status() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_doctors_on_collaboration_accepted() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_cro_policies() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.limit_published_news_items() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_patient_profile_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.touch_consortium_event() FROM PUBLIC, anon, authenticated;

-- Helper functions used in RLS policies: keep authenticated, revoke PUBLIC/anon
REVOKE EXECUTE ON FUNCTION public.check_pharma_cro_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_pharma_cro_request(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.patient_has_advocate_connection(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.patient_has_advocate_connection(text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.patient_has_doctor_connection(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.patient_has_doctor_connection(text) TO authenticated;

-- ------------------------------------------------------------------------------
-- 8. PERFORMANCE: Add covering indexes for unindexed foreign keys
-- ------------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_cro_doctor_invitations_cro_id
  ON public.cro_doctor_invitations (cro_id);
CREATE INDEX IF NOT EXISTS idx_patient_consents_trial_id
  ON public.patient_consents (trial_id);
CREATE INDEX IF NOT EXISTS idx_patient_profiles_advocate_connection_id
  ON public.patient_profiles (advocate_connection_id);
CREATE INDEX IF NOT EXISTS idx_patient_registrations_user_id
  ON public.patient_registrations (user_id);
CREATE INDEX IF NOT EXISTS idx_treatment_logs_application_id
  ON public.treatment_logs (application_id);
CREATE INDEX IF NOT EXISTS idx_trial_applications_user_id
  ON public.trial_applications (user_id);
CREATE INDEX IF NOT EXISTS idx_trial_cro_requests_cro_id
  ON public.trial_cro_requests (cro_id);
CREATE INDEX IF NOT EXISTS idx_trial_investigators_cro_id
  ON public.trial_investigators (cro_id);
