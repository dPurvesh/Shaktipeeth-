-- ==============================================================================
-- Migration: 0005_security_hardening.sql
-- Description: Complete security hardening addressing:
--   1. Drop legacy wide-open policies (trial applications, trial listings)
--   2. Stakeholder self-approval prevention (status = 'Pending' on insert, locked on update)
--   3. Doctor-patient connection spoofing protection & patient profile privacy
--   4. Identity immutability lock on connections and trial applications
--   5. Pharma drug pipeline privacy & self-approval prevention (Approved for Research only)
--   6. Pending/rejected trial proposals made private
--   7. Treatment logs insertion restricted to verified, connected doctors
--   8. Doctor and advocate codes lookup RPC (authenticated only, prevents scraping)
--   9. Advocate connections cleanup & Approved/Accepted alignment
--  10. Doctor research opportunities view preservation
--  11. Pharma trial applications view with phone and name blinded
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. DROP LEGACY LEAKY POLICIES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Anyone can submit trial applications" ON public.trial_applications;
DROP POLICY IF EXISTS "Public can read trial listings" ON public.trials;
DROP POLICY IF EXISTS "Public full access" ON public.trials;
DROP POLICY IF EXISTS "trials_read_policy" ON public.trials;
DROP POLICY IF EXISTS "Public full access" ON public.patient_doctor_connections;
DROP POLICY IF EXISTS "Public full access" ON public.patient_advocate_connections;
DROP POLICY IF EXISTS "Public full access" ON public.patient_bookmarks;
DROP POLICY IF EXISTS "Users can manage own bookmarks" ON public.patient_bookmarks;
DROP POLICY IF EXISTS "Users can manage their own bookmarks" ON public.patient_bookmarks;
CREATE POLICY "Users can manage own bookmarks"
ON public.patient_bookmarks FOR ALL
USING (
  public.is_admin()
  OR (auth.uid() IS NOT NULL AND auth.uid() = user_id)
  OR (
    auth.jwt() ->> 'email' IS NOT NULL 
    AND user_email IS NOT NULL 
    AND lower(user_email) = lower(auth.jwt() ->> 'email')
  )
)
WITH CHECK (
  public.is_admin()
  OR (auth.uid() IS NOT NULL AND auth.uid() = user_id)
  OR (
    auth.jwt() ->> 'email' IS NOT NULL 
    AND user_email IS NOT NULL 
    AND lower(user_email) = lower(auth.jwt() ->> 'email')
  )
);


-- ------------------------------------------------------------------------------
-- 2. STAKEHOLDER SELF-APPROVAL HARDENING
-- ------------------------------------------------------------------------------

-- Trigger function: Non-admins can only insert status = 'Pending'
CREATE OR REPLACE FUNCTION public.enforce_stakeholder_verification_pending()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.status := 'Pending';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_stakeholder_verification_pending() FROM PUBLIC, anon;

-- Trigger function: Non-admins cannot update status on verification tables
CREATE OR REPLACE FUNCTION public.lock_stakeholder_verification_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Only Admin can update stakeholder verification status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.lock_stakeholder_verification_status() FROM PUBLIC, anon;

-- Attach triggers to all 4 verification tables
DROP TRIGGER IF EXISTS trg_doctor_verif_pending ON public.doctor_verifications;
CREATE TRIGGER trg_doctor_verif_pending
BEFORE INSERT ON public.doctor_verifications
FOR EACH ROW EXECUTE FUNCTION public.enforce_stakeholder_verification_pending();

DROP TRIGGER IF EXISTS trg_doctor_verif_lock_status ON public.doctor_verifications;
CREATE TRIGGER trg_doctor_verif_lock_status
BEFORE UPDATE ON public.doctor_verifications
FOR EACH ROW EXECUTE FUNCTION public.lock_stakeholder_verification_status();

DROP TRIGGER IF EXISTS trg_pharma_verif_pending ON public.pharma_verifications;
CREATE TRIGGER trg_pharma_verif_pending
BEFORE INSERT ON public.pharma_verifications
FOR EACH ROW EXECUTE FUNCTION public.enforce_stakeholder_verification_pending();

DROP TRIGGER IF EXISTS trg_pharma_verif_lock_status ON public.pharma_verifications;
CREATE TRIGGER trg_pharma_verif_lock_status
BEFORE UPDATE ON public.pharma_verifications
FOR EACH ROW EXECUTE FUNCTION public.lock_stakeholder_verification_status();

DROP TRIGGER IF EXISTS trg_cro_verif_pending ON public.cro_verifications;
CREATE TRIGGER trg_cro_verif_pending
BEFORE INSERT ON public.cro_verifications
FOR EACH ROW EXECUTE FUNCTION public.enforce_stakeholder_verification_pending();

DROP TRIGGER IF EXISTS trg_cro_verif_lock_status ON public.cro_verifications;
CREATE TRIGGER trg_cro_verif_lock_status
BEFORE UPDATE ON public.cro_verifications
FOR EACH ROW EXECUTE FUNCTION public.lock_stakeholder_verification_status();

DROP TRIGGER IF EXISTS trg_advocate_verif_pending ON public.patient_advocate_verifications;
CREATE TRIGGER trg_advocate_verif_pending
BEFORE INSERT ON public.patient_advocate_verifications
FOR EACH ROW EXECUTE FUNCTION public.enforce_stakeholder_verification_pending();

DROP TRIGGER IF EXISTS trg_advocate_verif_lock_status ON public.patient_advocate_verifications;
CREATE TRIGGER trg_advocate_verif_lock_status
BEFORE UPDATE ON public.patient_advocate_verifications
FOR EACH ROW EXECUTE FUNCTION public.lock_stakeholder_verification_status();

-- Hardened RLS policies for verification tables (INSERT)
DROP POLICY IF EXISTS "Doctors can submit verification" ON public.doctor_verifications;
DROP POLICY IF EXISTS "Anyone can submit doctor verifications" ON public.doctor_verifications;
CREATE POLICY "Doctors can submit verification"
ON public.doctor_verifications FOR INSERT
WITH CHECK (
  public.is_admin()
  OR (
    coalesce(status, 'Pending') = 'Pending'
    AND (
      auth.jwt() ->> 'email' IS NULL 
      OR lower(email) = lower(auth.jwt() ->> 'email')
    )
  )
);

DROP POLICY IF EXISTS "Pharma can submit verification" ON public.pharma_verifications;
CREATE POLICY "Pharma can submit verification"
ON public.pharma_verifications FOR INSERT
WITH CHECK (
  public.is_admin()
  OR (
    coalesce(status, 'Pending') = 'Pending'
    AND (
      auth.jwt() ->> 'email' IS NULL 
      OR lower(email) = lower(auth.jwt() ->> 'email')
    )
  )
);

DROP POLICY IF EXISTS "CRO can submit verification" ON public.cro_verifications;
DROP POLICY IF EXISTS "Anyone can submit cro verifications" ON public.cro_verifications;
CREATE POLICY "CRO can submit verification"
ON public.cro_verifications FOR INSERT
WITH CHECK (
  public.is_admin()
  OR (
    coalesce(status, 'Pending') = 'Pending'
    AND (
      auth.jwt() ->> 'email' IS NULL 
      OR lower(email) = lower(auth.jwt() ->> 'email')
    )
  )
);

DROP POLICY IF EXISTS "Advocates can submit verification" ON public.patient_advocate_verifications;
DROP POLICY IF EXISTS "Anyone can insert advocate verifications" ON public.patient_advocate_verifications;
CREATE POLICY "Advocates can submit verification"
ON public.patient_advocate_verifications FOR INSERT
WITH CHECK (
  public.is_admin()
  OR (
    coalesce(status, 'Pending') = 'Pending'
    AND (
      auth.jwt() ->> 'email' IS NULL 
      OR lower(email) = lower(auth.jwt() ->> 'email')
    )
  )
);


-- ------------------------------------------------------------------------------
-- 3. DOCTOR CONNECTION HOLE & IDENTITY LOCK
-- ------------------------------------------------------------------------------

-- Ensure patient_doctor_connections cannot be forged with Approved status
CREATE OR REPLACE FUNCTION public.enforce_connection_pending()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.status := 'Pending';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_connection_pending() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_doctor_conn_pending ON public.patient_doctor_connections;
CREATE TRIGGER trg_doctor_conn_pending
BEFORE INSERT ON public.patient_doctor_connections
FOR EACH ROW EXECUTE FUNCTION public.enforce_connection_pending();

-- Lock identity on connection tables: participants cannot be rewritten during updates
CREATE OR REPLACE FUNCTION public.lock_connection_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF NEW.patient_email IS DISTINCT FROM OLD.patient_email THEN
      RAISE EXCEPTION 'patient_email cannot be modified';
    END IF;
    IF TG_TABLE_NAME = 'patient_doctor_connections' AND NEW.doctor_email IS DISTINCT FROM OLD.doctor_email THEN
      RAISE EXCEPTION 'doctor_email cannot be modified';
    END IF;
    IF TG_TABLE_NAME = 'patient_advocate_connections' AND NEW.advocate_email IS DISTINCT FROM OLD.advocate_email THEN
      RAISE EXCEPTION 'advocate_email cannot be modified';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.lock_connection_identity() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_lock_doc_conn_identity ON public.patient_doctor_connections;
CREATE TRIGGER trg_lock_doc_conn_identity
BEFORE UPDATE ON public.patient_doctor_connections
FOR EACH ROW EXECUTE FUNCTION public.lock_connection_identity();

DROP TRIGGER IF EXISTS trg_lock_adv_conn_identity ON public.patient_advocate_connections;
CREATE TRIGGER trg_lock_adv_conn_identity
BEFORE UPDATE ON public.patient_advocate_connections
FOR EACH ROW EXECUTE FUNCTION public.lock_connection_identity();

-- Hardened RLS on patient_doctor_connections
DROP POLICY IF EXISTS "Involved parties can insert doctor connections" ON public.patient_doctor_connections;
DROP POLICY IF EXISTS "Patients can view and create connections" ON public.patient_doctor_connections;
DROP POLICY IF EXISTS "Doctors can view and manage their connections" ON public.patient_doctor_connections;
DROP POLICY IF EXISTS "Involved parties can update doctor connections" ON public.patient_doctor_connections;
DROP POLICY IF EXISTS "Involved parties can view doctor connections" ON public.patient_doctor_connections;

-- SELECT: Involved parties and admins only
CREATE POLICY "Involved parties can view doctor connections"
ON public.patient_doctor_connections FOR SELECT
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL 
    AND (
      lower(patient_email) = lower(auth.jwt() ->> 'email')
      OR lower(doctor_email) = lower(auth.jwt() ->> 'email')
    )
  )
);

-- INSERT: Only PATIENT can initiate connection to an approved doctor (blocks doctor self-connection)
CREATE POLICY "Patients can insert doctor connections"
ON public.patient_doctor_connections FOR INSERT
WITH CHECK (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND status = 'Pending'
    AND lower(patient_email) = lower(auth.jwt() ->> 'email')
    AND EXISTS (
      SELECT 1 FROM public.doctor_verifications dv
      WHERE lower(dv.email) = lower(patient_doctor_connections.doctor_email)
        AND dv.status = 'Approved'
    )
  )
);

-- UPDATE: Doctor can approve/reject; Patient can only disconnect
CREATE POLICY "Doctors and patients update connections"
ON public.patient_doctor_connections FOR UPDATE
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND (
      lower(doctor_email) = lower(auth.jwt() ->> 'email')
      OR lower(patient_email) = lower(auth.jwt() ->> 'email')
    )
  )
)
WITH CHECK (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND (
      -- Doctor approving/rejecting
      (
        lower(doctor_email) = lower(auth.jwt() ->> 'email')
        AND EXISTS (
          SELECT 1 FROM public.doctor_verifications dv
          WHERE lower(dv.email) = lower(auth.jwt() ->> 'email')
            AND dv.status = 'Approved'
        )
        AND status IN ('Approved', 'Rejected', 'Disconnected')
      )
      -- Patient disconnecting
      OR (
        lower(patient_email) = lower(auth.jwt() ->> 'email')
        AND status = 'Disconnected'
      )
    )
  )
);

-- Secure patient_profiles SELECT: Require verified doctor AND approved connection
DROP POLICY IF EXISTS "Connected doctors can view patient profiles" ON public.patient_profiles;
DROP POLICY IF EXISTS "Doctors can view connected patient profiles" ON public.patient_profiles;
CREATE POLICY "Connected doctors can view patient profiles"
ON public.patient_profiles FOR SELECT
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.patient_doctor_connections pdc
      JOIN public.doctor_verifications dv ON lower(dv.email) = lower(pdc.doctor_email)
      WHERE lower(pdc.patient_email) = lower(patient_profiles.email)
        AND lower(pdc.doctor_email) = lower(auth.jwt() ->> 'email')
        AND pdc.status = 'Approved'
        AND dv.status = 'Approved'
    )
  )
);

-- Secure patient_profiles for Advocates: Require verified advocate AND approved/accepted connection
DROP POLICY IF EXISTS "Advocates can view connected patient profiles" ON public.patient_profiles;
CREATE POLICY "Advocates can view connected patient profiles"
ON public.patient_profiles FOR SELECT
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.patient_advocate_connections pac
      JOIN public.patient_advocate_verifications pav ON lower(pav.email) = lower(pac.advocate_email)
      WHERE lower(pac.patient_email) = lower(patient_profiles.email)
        AND lower(pac.advocate_email) = lower(auth.jwt() ->> 'email')
        AND pac.status IN ('Approved', 'Accepted')
        AND pav.status = 'Approved'
    )
  )
);


-- ------------------------------------------------------------------------------
-- 4. TRIAL APPLICATIONS: 100% DOCTOR-DRIVEN + ADMIN & PHARMA WORKFLOW
-- ------------------------------------------------------------------------------

-- Ensure trial applications must start as 'Pending Admin Approval'
CREATE OR REPLACE FUNCTION public.enforce_trial_application_initial_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.status := 'Pending Admin Approval';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_trial_application_initial_status() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_trial_application_initial_status ON public.trial_applications;
CREATE TRIGGER trg_trial_application_initial_status
BEFORE INSERT ON public.trial_applications
FOR EACH ROW EXECUTE FUNCTION public.enforce_trial_application_initial_status();

-- Lock identity on trial applications: patient, doctor, pharma, trial cannot be changed
CREATE OR REPLACE FUNCTION public.lock_trial_application_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF NEW.patient_email IS DISTINCT FROM OLD.patient_email THEN
      RAISE EXCEPTION 'patient_email cannot be modified';
    END IF;
    IF NEW.trial_id IS DISTINCT FROM OLD.trial_id THEN
      RAISE EXCEPTION 'trial_id cannot be modified';
    END IF;
    IF NEW.pharma_email IS DISTINCT FROM OLD.pharma_email THEN
      RAISE EXCEPTION 'pharma_email cannot be modified';
    END IF;
    IF NEW.doctor_contact IS DISTINCT FROM OLD.doctor_contact THEN
      RAISE EXCEPTION 'doctor_contact cannot be modified';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.lock_trial_application_identity() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_lock_trial_app_identity ON public.trial_applications;
CREATE TRIGGER trg_lock_trial_app_identity
BEFORE UPDATE ON public.trial_applications
FOR EACH ROW EXECUTE FUNCTION public.lock_trial_application_identity();

-- Drop overly broad insert & update policies
DROP POLICY IF EXISTS "Doctors and patients can submit applications" ON public.trial_applications;
DROP POLICY IF EXISTS "Admins and Pharma can update applications" ON public.trial_applications;
DROP POLICY IF EXISTS "Approved doctors can submit applications" ON public.trial_applications;
DROP POLICY IF EXISTS "Admins full update on applications" ON public.trial_applications;
DROP POLICY IF EXISTS "Pharma can update assigned applications" ON public.trial_applications;
DROP POLICY IF EXISTS "Doctors can update their submitted applications" ON public.trial_applications;
DROP POLICY IF EXISTS "Patients can withdraw own applications" ON public.trial_applications;

-- INSERT: Only approved doctor for an approved connected patient can submit
CREATE POLICY "Approved doctors can submit applications"
ON public.trial_applications FOR INSERT
WITH CHECK (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND lower(doctor_contact) = lower(auth.jwt() ->> 'email')
    -- Doctor must be approved
    AND EXISTS (
      SELECT 1 FROM public.doctor_verifications dv
      WHERE lower(dv.email) = lower(auth.jwt() ->> 'email')
        AND dv.status = 'Approved'
    )
    -- Patient must have an approved connection with this doctor
    AND EXISTS (
      SELECT 1 FROM public.patient_doctor_connections pdc
      WHERE lower(pdc.doctor_email) = lower(auth.jwt() ->> 'email')
        AND lower(pdc.patient_email) = lower(trial_applications.patient_email)
        AND pdc.status = 'Approved'
    )
  )
);

-- UPDATE: Admin can update any application
CREATE POLICY "Admins full update on applications"
ON public.trial_applications FOR UPDATE
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- UPDATE: Pharma can only review and accept/reject assigned applications
CREATE POLICY "Pharma can update assigned applications"
ON public.trial_applications FOR UPDATE
USING (
  auth.jwt() ->> 'email' IS NOT NULL
  AND lower(coalesce(pharma_email, assigned_pharma_email, '')) = lower(auth.jwt() ->> 'email')
  AND status IN ('Pending Pharma Acceptance', 'Accepted', 'Rejected by Pharma')
)
WITH CHECK (
  auth.jwt() ->> 'email' IS NOT NULL
  AND lower(coalesce(pharma_email, assigned_pharma_email, '')) = lower(auth.jwt() ->> 'email')
  AND status IN ('Accepted', 'Rejected by Pharma')
);

-- UPDATE: Doctor can withdraw their own application on patient request
CREATE POLICY "Doctors can update their submitted applications"
ON public.trial_applications FOR UPDATE
USING (
  auth.jwt() ->> 'email' IS NOT NULL
  AND lower(coalesce(doctor_contact, applicant_email, '')) = lower(auth.jwt() ->> 'email')
)
WITH CHECK (
  auth.jwt() ->> 'email' IS NOT NULL
  AND lower(coalesce(doctor_contact, applicant_email, '')) = lower(auth.jwt() ->> 'email')
  AND status = 'Withdrawn'
);

-- SELECT on trial_applications base table: Restricted to Admin, applicant Doctor, and Patient
DROP POLICY IF EXISTS "Patients can view own applications" ON public.trial_applications;
CREATE POLICY "Involved doctors and patients view applications"
ON public.trial_applications FOR SELECT
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL AND (
      lower(coalesce(patient_email, '')) = lower(auth.jwt() ->> 'email')
      OR lower(coalesce(applicant_email, '')) = lower(auth.jwt() ->> 'email')
      OR lower(coalesce(doctor_contact, '')) = lower(auth.jwt() ->> 'email')
    )
  )
);

-- SECURE VIEW FOR PHARMA: Blinds patient phone and name, exposes email and medical fields
DROP VIEW IF EXISTS public.pharma_trial_applications_view CASCADE;
CREATE VIEW public.pharma_trial_applications_view WITH (security_invoker = false) AS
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
FROM public.trial_applications;

REVOKE ALL ON public.pharma_trial_applications_view FROM PUBLIC, anon;
GRANT SELECT ON public.pharma_trial_applications_view TO authenticated;


-- ------------------------------------------------------------------------------
-- 5. PHARMA DRUGS HARDENING & DOCTOR RESEARCH OPPORTUNITIES
-- ------------------------------------------------------------------------------

-- Prevent Pharma from setting drug status to 'Approved for Research'
CREATE OR REPLACE FUNCTION public.check_pharma_drug_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.status = 'Approved for Research' THEN
        NEW.status := 'Active';
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.status = 'Approved for Research' AND OLD.status IS DISTINCT FROM 'Approved for Research' THEN
        RAISE EXCEPTION 'Only Admin can approve drugs for research.';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.check_pharma_drug_status() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_check_pharma_drug_status ON public.pharma_drugs;
CREATE TRIGGER trg_check_pharma_drug_status
BEFORE INSERT OR UPDATE ON public.pharma_drugs
FOR EACH ROW EXECUTE FUNCTION public.check_pharma_drug_status();

-- Tighten SELECT: CROs only see drugs that are explicitly 'Approved for Research' (removes unapproved seeking_cro bypass)
DROP POLICY IF EXISTS "Pharma and CRO can view drugs" ON public.pharma_drugs;
CREATE POLICY "Pharma and CRO can view drugs"
ON public.pharma_drugs FOR SELECT
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL 
    AND lower(pharma_email) = lower(auth.jwt() ->> 'email')
  )
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.cro_verifications cv
      WHERE lower(cv.email) = lower(auth.jwt() ->> 'email')
        AND cv.status = 'Approved'
    )
    AND status = 'Approved for Research'
  )
);

-- Crucial: Allow approved doctors to view drugs in accepted collaborations so doctor_research_opportunities view is NOT empty!
DROP POLICY IF EXISTS "Approved doctors can view drugs in accepted collaborations" ON public.pharma_drugs;
CREATE POLICY "Approved doctors can view drugs in accepted collaborations"
ON public.pharma_drugs FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.cro_pharma_collaborations c
    WHERE c.drug_id = pharma_drugs.id
      AND c.status = 'Accepted'
      AND EXISTS (
        SELECT 1 FROM public.doctor_verifications dv
        WHERE lower(dv.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
          AND dv.status = 'Approved'
      )
  )
);


-- ------------------------------------------------------------------------------
-- 6. TRIALS CATALOG VISIBILITY
-- ------------------------------------------------------------------------------

-- Ensure pending and rejected trials are NOT public
DROP POLICY IF EXISTS "Public can view active trials" ON public.trials;
CREATE POLICY "Public can view active trials"
ON public.trials FOR SELECT
USING (
  (coalesce(approval_status, 'Approved') = 'Approved' AND coalesce(is_published, true) = true)
  OR public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL 
    AND proposer_email IS NOT NULL 
    AND lower(proposer_email) = lower(auth.jwt() ->> 'email')
  )
);


-- ------------------------------------------------------------------------------
-- 7. TREATMENT LOGS HARDENING
-- ------------------------------------------------------------------------------

-- Doctors can only insert treatment logs for connected, approved patients
DROP POLICY IF EXISTS "Doctors can insert treatment logs" ON public.treatment_logs;
CREATE POLICY "Doctors can insert treatment logs"
ON public.treatment_logs FOR INSERT
WITH CHECK (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND lower(doctor_email) = lower(auth.jwt() ->> 'email')
    AND EXISTS (
      SELECT 1 FROM public.doctor_verifications dv
      WHERE lower(dv.email) = lower(auth.jwt() ->> 'email')
        AND dv.status = 'Approved'
    )
    AND EXISTS (
      SELECT 1 FROM public.patient_doctor_connections pdc
      WHERE lower(pdc.doctor_email) = lower(auth.jwt() ->> 'email')
        AND lower(pdc.patient_email) = lower(treatment_logs.patient_email)
        AND pdc.status = 'Approved'
    )
  )
);


-- ------------------------------------------------------------------------------
-- 8. DOCTOR & ADVOCATE CODES LOOKUP RPC (AUTHENTICATED ONLY, PREVENTS SCRAPING)
-- ------------------------------------------------------------------------------

-- RPC to look up single doctor by code (without exposing full table)
CREATE OR REPLACE FUNCTION public.lookup_doctor_code(p_code text)
RETURNS TABLE (doctor_email text, doctor_name text, hospital_name text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT 
    dc.doctor_email,
    COALESCE(dv.doctor_name, 'Doctor') AS doctor_name,
    COALESCE(dv.hospital_name, 'Medical Center') AS hospital_name
  FROM public.doctor_codes dc
  JOIN public.doctor_verifications dv ON lower(dv.email) = lower(dc.doctor_email)
  WHERE upper(trim(dc.doctor_code)) = upper(trim(p_code))
    AND dv.status = 'Approved'
  LIMIT 1;
$$;

-- RPC to look up single advocate by code (corrected column: advocate_name)
CREATE OR REPLACE FUNCTION public.lookup_advocate_code(p_code text)
RETURNS TABLE (advocate_email text, advocate_name text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT 
    pac.advocate_email,
    COALESCE(pav.advocate_name, 'Patient Advocate') AS advocate_name
  FROM public.patient_advocate_codes pac
  JOIN public.patient_advocate_verifications pav ON lower(pav.email) = lower(pac.advocate_email)
  WHERE upper(trim(pac.advocate_code)) = upper(trim(p_code))
    AND pav.status = 'Approved'
  LIMIT 1;
$$;

-- Only authenticated users (logged-in patients/advocates) can execute code lookup
REVOKE ALL ON FUNCTION public.lookup_doctor_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lookup_doctor_code(text) TO authenticated;

REVOKE ALL ON FUNCTION public.lookup_advocate_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lookup_advocate_code(text) TO authenticated;

-- Tighten doctor_codes SELECT to owner doctor and admin only
DROP POLICY IF EXISTS "Anyone can look up doctor code" ON public.doctor_codes;
DROP POLICY IF EXISTS "Doctors and admins view doctor codes" ON public.doctor_codes;
CREATE POLICY "Doctors and admins view doctor codes"
ON public.doctor_codes FOR SELECT
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL 
    AND lower(doctor_email) = lower(auth.jwt() ->> 'email')
  )
);

-- Tighten patient_advocate_codes SELECT to owner advocate and admin only
DROP POLICY IF EXISTS "Anyone can look up advocate code" ON public.patient_advocate_codes;
DROP POLICY IF EXISTS "Advocates and admins view advocate codes" ON public.patient_advocate_codes;
CREATE POLICY "Advocates and admins view advocate codes"
ON public.patient_advocate_codes FOR SELECT
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL 
    AND lower(advocate_email) = lower(auth.jwt() ->> 'email')
  )
);


-- ------------------------------------------------------------------------------
-- 9. ADVOCATE CONNECTIONS & APPROVED/ACCEPTED ALIGNMENT
-- ------------------------------------------------------------------------------

-- Ensure advocate connections start as Pending
DROP TRIGGER IF EXISTS trg_advocate_conn_pending ON public.patient_advocate_connections;
CREATE TRIGGER trg_advocate_conn_pending
BEFORE INSERT ON public.patient_advocate_connections
FOR EACH ROW EXECUTE FUNCTION public.enforce_connection_pending();

-- Drop wide-open policy
DROP POLICY IF EXISTS "Anyone can insert advocate connections" ON public.patient_advocate_connections;
DROP POLICY IF EXISTS "Involved parties can insert advocate connections" ON public.patient_advocate_connections;

-- Enforce Pending and authentic caller
CREATE POLICY "Involved parties can insert advocate connections"
ON public.patient_advocate_connections FOR INSERT
WITH CHECK (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL
    AND coalesce(status, 'Pending') = 'Pending'
    AND (
      lower(patient_email) = lower(auth.jwt() ->> 'email')
      OR lower(advocate_email) = lower(auth.jwt() ->> 'email')
    )
  )
);
