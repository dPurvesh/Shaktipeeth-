-- ==============================================================================
-- MIGRATION 0008: COMPREHENSIVE SECURITY HARDENING (STAGE 2) - FINAL HARDENED
-- ==============================================================================
-- 1. Storage: 10 MB limit, strict MIME types, folder isolation (anon & auth in verifications/, auth in auth.uid()/).
-- 2. Notifications: Remove open INSERT; inserts only via SECURITY DEFINER triggers and Admin.
-- 3. Audit Logs: Drop all open INSERT policies; route strictly through log_audit_event() (authenticated only).
-- 4. Patient Consents: Doctor insert restricted to Approved connections; patient-only approve/decline; email freeze.
-- 5. Verification Tables: Strict owner/admin-only base table access; sanitized views with caller filters;
--    doctor_research_opportunities restricted strictly to approved doctors & admin.
-- 6. Advocate Connections: Advocate sets Accepted/Rejected on Pending rows; patient sets Disconnected/Rejected;
--    email immutability trigger with Admin exemption.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. STORAGE: BUCKET LIMITS & FOLDER ISOLATION
-- ------------------------------------------------------------------------------
UPDATE storage.buckets
SET file_size_limit = 10485760, -- 10 MB in bytes
    allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png']
WHERE id = 'documents';

DROP POLICY IF EXISTS "Anyone can upload documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated and verification uploads" ON storage.objects;
DROP POLICY IF EXISTS "Anonymous verifications upload" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated user folder upload" ON storage.objects;

-- Anonymous uploads allowed ONLY inside the verifications/ folder
CREATE POLICY "Anonymous verifications upload"
ON storage.objects FOR INSERT
TO anon
WITH CHECK (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = 'verifications'
);

-- Authenticated users allowed into their own folder OR into verifications/ for onboarding
CREATE POLICY "Authenticated user folder upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'documents'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR (storage.foldername(name))[1] = 'verifications'
    OR public.is_admin()
  )
);

-- ------------------------------------------------------------------------------
-- 2. NOTIFICATIONS: REMOVE OPEN INSERT POLICY
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated users can create notifications" ON public.notifications;
DROP POLICY IF EXISTS "Admins can create notifications" ON public.notifications;

CREATE POLICY "Admins can create notifications"
ON public.notifications FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 3. AUDIT LOGS: REMOVE OPEN INSERT & ENFORCE SECURE ACTOR IDENTITY
-- ------------------------------------------------------------------------------
-- Drop all direct client insert policies (direct inserts are 100% blocked)
DROP POLICY IF EXISTS "Authenticated insert audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Authenticated secure audit logs insert" ON public.audit_logs;

-- SECURITY DEFINER RPC to safely log audit events from auth.jwt()
CREATE OR REPLACE FUNCTION public.log_audit_event(
  p_event_type text,
  p_target_email text DEFAULT '',
  p_details jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor text;
  v_id uuid;
BEGIN
  IF auth.jwt() ->> 'email' IS NULL THEN
    RAISE EXCEPTION 'Authentication required to log audit events';
  END IF;

  v_actor := auth.jwt()->>'email';

  INSERT INTO public.audit_logs (event_type, actor_email, target_email, details)
  VALUES (p_event_type, v_actor, COALESCE(p_target_email, ''), p_details)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- Grant strictly to authenticated only (no anonymous access)
REVOKE ALL ON FUNCTION public.log_audit_event(text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_audit_event(text, text, jsonb) TO authenticated;

-- BEFORE INSERT trigger ensuring actor_email cannot be spoofed on direct insert
CREATE OR REPLACE FUNCTION public.enforce_audit_log_actor()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.jwt() ->> 'email' IS NOT NULL THEN
    NEW.actor_email := auth.jwt() ->> 'email';
  ELSE
    NEW.actor_email := 'anonymous';
  END IF;
  IF NEW.target_email IS NULL THEN
    NEW.target_email := '';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_log_actor ON public.audit_logs;
CREATE TRIGGER trg_audit_log_actor
BEFORE INSERT ON public.audit_logs
FOR EACH ROW EXECUTE FUNCTION public.enforce_audit_log_actor();

-- ------------------------------------------------------------------------------
-- 4. PATIENT CONSENTS: APPROVED CONNECTION CHECK, PATIENT-ONLY DECISION & IMMUTABILITY
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Doctors can request consent" ON public.patient_consents;
CREATE POLICY "Doctors can request consent"
ON public.patient_consents FOR INSERT
TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND lower(doctor_email) = lower(auth.jwt() ->> 'email')
    AND consent_status = 'pending'
    AND EXISTS (
      SELECT 1 FROM public.patient_doctor_connections pdc
      WHERE lower(pdc.doctor_email) = lower(patient_consents.doctor_email)
        AND lower(pdc.patient_email) = lower(patient_consents.patient_email)
        AND pdc.status = 'Approved'
    )
  )
);

DROP POLICY IF EXISTS "Patients and doctors can update consent" ON public.patient_consents;
DROP POLICY IF EXISTS "Patients update consent status" ON public.patient_consents;
CREATE POLICY "Patients update consent status"
ON public.patient_consents FOR UPDATE
TO authenticated
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND lower(patient_email) = lower(auth.jwt() ->> 'email')
  )
)
WITH CHECK (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND lower(patient_email) = lower(auth.jwt() ->> 'email')
    AND consent_status IN ('approved', 'declined')
  )
);

CREATE OR REPLACE FUNCTION public.lock_patient_consent_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF NEW.patient_email IS DISTINCT FROM OLD.patient_email THEN
      RAISE EXCEPTION 'patient_email cannot be modified after consent request creation';
    END IF;
    IF NEW.doctor_email IS DISTINCT FROM OLD.doctor_email THEN
      RAISE EXCEPTION 'doctor_email cannot be modified after consent request creation';
    END IF;
    IF NEW.trial_id IS DISTINCT FROM OLD.trial_id THEN
      RAISE EXCEPTION 'trial_id cannot be modified after consent request creation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_lock_patient_consent_identity ON public.patient_consents;
CREATE TRIGGER trg_lock_patient_consent_identity
BEFORE UPDATE ON public.patient_consents
FOR EACH ROW EXECUTE FUNCTION public.lock_patient_consent_identity();

-- ------------------------------------------------------------------------------
-- 5. VERIFICATION TABLES: OWNER/ADMIN RLS, SANITIZED VIEWS & RESEARCH OPPORTUNITIES
-- ------------------------------------------------------------------------------
-- Base tables are strictly owner and admin only (no cross-table subqueries, no recursion)
DROP POLICY IF EXISTS "Doctors can view own verification" ON public.doctor_verifications;
DROP POLICY IF EXISTS "Doctor verifications select policy" ON public.doctor_verifications;
CREATE POLICY "Doctor verifications select policy"
ON public.doctor_verifications FOR SELECT
TO authenticated
USING (
  public.is_admin()
  OR (auth.jwt() ->> 'email' IS NOT NULL AND lower(email) = lower(auth.jwt() ->> 'email'))
);

DROP POLICY IF EXISTS "Advocates can view own verification" ON public.patient_advocate_verifications;
DROP POLICY IF EXISTS "Advocate verifications select policy" ON public.patient_advocate_verifications;
CREATE POLICY "Advocate verifications select policy"
ON public.patient_advocate_verifications FOR SELECT
TO authenticated
USING (
  public.is_admin()
  OR (auth.jwt() ->> 'email' IS NOT NULL AND lower(email) = lower(auth.jwt() ->> 'email'))
);

DROP POLICY IF EXISTS "Pharma can view own verification" ON public.pharma_verifications;
DROP POLICY IF EXISTS "Pharma verifications select policy" ON public.pharma_verifications;
CREATE POLICY "Pharma verifications select policy"
ON public.pharma_verifications FOR SELECT
TO authenticated
USING (
  public.is_admin()
  OR (auth.jwt() ->> 'email' IS NOT NULL AND lower(email) = lower(auth.jwt() ->> 'email'))
);

DROP POLICY IF EXISTS "CRO can view own verification" ON public.cro_verifications;
DROP POLICY IF EXISTS "CRO verifications select policy" ON public.cro_verifications;
CREATE POLICY "CRO verifications select policy"
ON public.cro_verifications FOR SELECT
TO authenticated
USING (
  public.is_admin()
  OR (auth.jwt() ->> 'email' IS NOT NULL AND lower(email) = lower(auth.jwt() ->> 'email'))
);

-- Sanitized View: Patient "My Doctors" with strict caller filter
-- Only returns connections where caller is the patient and status is Approved
CREATE OR REPLACE VIEW public.patient_connected_doctors_view WITH (security_invoker = false) AS
SELECT 
  pdc.id AS connection_id,
  pdc.patient_email,
  pdc.doctor_email,
  pdc.status AS connection_status,
  dv.doctor_name,
  dv.hospital_name,
  dv.specialization,
  dv.city,
  dv.state
FROM public.patient_doctor_connections pdc
JOIN public.doctor_verifications dv ON lower(pdc.doctor_email) = lower(dv.email)
WHERE pdc.status = 'Approved'
  AND (
    public.is_admin()
    OR lower(pdc.patient_email) = lower(coalesce(auth.jwt()->>'email', ''))
  );

REVOKE ALL ON public.patient_connected_doctors_view FROM PUBLIC, anon;
GRANT SELECT ON public.patient_connected_doctors_view TO authenticated;

-- Sanitized View: Patient "My Advocates" with strict caller filter
-- Only returns connections where caller is the patient and status is Accepted
CREATE OR REPLACE VIEW public.patient_connected_advocates_view WITH (security_invoker = false) AS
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
WHERE pac.status = 'Accepted'
  AND (
    public.is_admin()
    OR lower(pac.patient_email) = lower(coalesce(auth.jwt()->>'email', ''))
  );

REVOKE ALL ON public.patient_connected_advocates_view FROM PUBLIC, anon;
GRANT SELECT ON public.patient_connected_advocates_view TO authenticated;

-- Research Opportunities View: Uses CREATE OR REPLACE without CASCADE
-- Restricted strictly to verified approved doctors and admin
CREATE OR REPLACE VIEW public.doctor_research_opportunities WITH (security_invoker = false) AS
SELECT 
  c.id AS collaboration_id,
  c.drug_id,
  c.cro_email,
  COALESCE(cro.company_name, cro.contact_name, c.cro_email) AS cro_company_name,
  c.pharma_email,
  COALESCE(p.company_name, p.contact_name, c.pharma_email) AS pharma_company_name,
  c.number_of_doctors,
  c.status,
  c.created_at,
  d.drug_name,
  d.therapeutic_area,
  d.phase,
  d.target_indication,
  d.mechanism_of_action,
  d.description AS drug_description
FROM public.cro_pharma_collaborations c
JOIN public.pharma_drugs d ON c.drug_id = d.id
LEFT JOIN public.cro_verifications cro ON lower(c.cro_email) = lower(cro.email)
LEFT JOIN public.pharma_verifications p ON lower(c.pharma_email) = lower(p.email)
WHERE c.status = 'Accepted'
  AND (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.doctor_verifications dv
      WHERE lower(dv.email) = lower(coalesce(auth.jwt()->>'email', ''))
        AND dv.status = 'Approved'
    )
  );

REVOKE ALL ON public.doctor_research_opportunities FROM PUBLIC, anon;
GRANT SELECT ON public.doctor_research_opportunities TO authenticated;

-- Sanitized Public Directory View (Granted strictly to authenticated; revoked from anon)
CREATE OR REPLACE VIEW public.public_verified_directory_view WITH (security_invoker = false) AS
SELECT 
  id,
  doctor_name AS display_name,
  hospital_name AS organization_name,
  'Doctor' AS role_type,
  city,
  state,
  specialization
FROM public.doctor_verifications
WHERE status = 'Approved'

UNION ALL

SELECT 
  id,
  company_name AS display_name,
  company_name AS organization_name,
  'Pharma' AS role_type,
  city,
  state,
  specialization
FROM public.pharma_verifications
WHERE status = 'Approved'

UNION ALL

SELECT 
  id,
  company_name AS display_name,
  company_name AS organization_name,
  'CRO' AS role_type,
  city,
  state,
  specialization
FROM public.cro_verifications
WHERE status = 'Approved'

UNION ALL

SELECT 
  id,
  advocate_name AS display_name,
  organization AS organization_name,
  'Patient Advocate' AS role_type,
  city,
  state,
  specialization
FROM public.patient_advocate_verifications
WHERE status = 'Approved';

REVOKE ALL ON public.public_verified_directory_view FROM PUBLIC, anon;
GRANT SELECT ON public.public_verified_directory_view TO authenticated;

-- ------------------------------------------------------------------------------
-- 6. PATIENT ADVOCATE CONNECTIONS: UPDATE POLICY & IMMUTABLE IDENTITY
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Involved parties can update advocate connections" ON public.patient_advocate_connections;
DROP POLICY IF EXISTS "Advocates and patients update connections" ON public.patient_advocate_connections;

CREATE POLICY "Advocates and patients update connections"
ON public.patient_advocate_connections FOR UPDATE
TO authenticated
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND (
      -- Advocate can only update Pending rows where they are the recipient
      (
        lower(advocate_email) = lower(auth.jwt() ->> 'email')
        AND status = 'Pending'
      )
      -- Patient can update their own rows
      OR (
        lower(patient_email) = lower(auth.jwt() ->> 'email')
      )
    )
  )
)
WITH CHECK (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND (
      -- Advocate sets Accepted or Rejected
      (
        lower(advocate_email) = lower(auth.jwt() ->> 'email')
        AND status IN ('Accepted', 'Rejected')
      )
      -- Patient can set Disconnected or Rejected
      OR (
        lower(patient_email) = lower(auth.jwt() ->> 'email')
        AND status IN ('Disconnected', 'Rejected')
      )
    )
  )
);

-- Trigger: Locks patient_email, advocate_email, id, and created_at from modification.
-- Exempts Admin so administrative corrections remain possible.
CREATE OR REPLACE FUNCTION public.lock_adv_conn_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF NEW.patient_email IS DISTINCT FROM OLD.patient_email THEN
      RAISE EXCEPTION 'patient_email cannot be modified';
    END IF;
    IF NEW.advocate_email IS DISTINCT FROM OLD.advocate_email THEN
      RAISE EXCEPTION 'advocate_email cannot be modified';
    END IF;
    IF NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'connection id cannot be modified';
    END IF;
    IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'created_at cannot be modified';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_lock_adv_conn_identity ON public.patient_advocate_connections;
CREATE TRIGGER trg_lock_adv_conn_identity
BEFORE UPDATE ON public.patient_advocate_connections
FOR EACH ROW EXECUTE FUNCTION public.lock_adv_conn_identity();
