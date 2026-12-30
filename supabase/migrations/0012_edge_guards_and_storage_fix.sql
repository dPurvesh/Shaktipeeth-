-- ==============================================================================
-- MIGRATION 0012: Edge RLS Guards, Storage Patient-Reg Fallback & State Machine
-- Fixes: R-2, R-5, R-6 (from Post-Fix Re-Audit)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. R-2: Include 'Withdrawn' in pharma_trial_applications_view
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.pharma_trial_applications_view
WITH (security_invoker = false) AS
SELECT
  id, trial_id, trial_title, patient_email,
  'Confidential'::text AS patient_name,
  NULL::text AS patient_phone,
  doctor_name, doctor_contact, applicant_email,
  pharma_email, assigned_pharma_email,
  age, gender, cancer_type, cancer_stage, biomarkers,
  prior_treatments, performance_status, summary,
  status, rejection_reason,
  admin_reviewed_at, admin_reviewed_by,
  pharma_reviewed_at, pharma_reviewed_by,
  created_at
FROM public.trial_applications
WHERE public.is_admin()
  OR (
    lower(COALESCE(pharma_email, assigned_pharma_email, '')) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
    AND status IN ('Pending Pharma Acceptance', 'Accepted', 'Rejected by Pharma', 'Rejected', 'Withdrawn')
  );

REVOKE ALL ON public.pharma_trial_applications_view FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.pharma_trial_applications_view TO authenticated;

-- ------------------------------------------------------------------------------
-- 2. R-5: Extend storage.objects SELECT to patient_registrations & normalize InitPlan
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Scoped document read access" ON storage.objects;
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
      JOIN public.patient_doctor_connections pdc ON lower(pdc.patient_email) = lower(pp.email)
      JOIN public.doctor_verifications dv ON lower(dv.email) = lower(pdc.doctor_email)
      WHERE pp.user_id::text = (storage.foldername(storage.objects.name))[1]
        AND pdc.status = 'Approved'
        AND dv.status = 'Approved'
        AND lower(pdc.doctor_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
    )
    OR EXISTS (
      SELECT 1
      FROM public.patient_registrations pr
      JOIN public.patient_doctor_connections pdc ON lower(pdc.patient_email) = lower(pr.email)
      JOIN public.doctor_verifications dv ON lower(dv.email) = lower(pdc.doctor_email)
      WHERE pr.user_id::text = (storage.foldername(storage.objects.name))[1]
        AND pdc.status = 'Approved'
        AND dv.status = 'Approved'
        AND lower(pdc.doctor_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
    )
    OR EXISTS (
      SELECT 1
      FROM public.trial_applications ta
      WHERE (ta.medical_history_doc = storage.objects.name OR ta.medical_doc_url = storage.objects.name)
        AND (
          lower(COALESCE(ta.patient_email, '')) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
          OR lower(COALESCE(ta.doctor_contact, ta.applicant_email, '')) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
        )
    )
  )
);

-- ------------------------------------------------------------------------------
-- 3. R-6: Identity-lock triggers (prevent user_id / email / assigned_pharma swaps)
-- ------------------------------------------------------------------------------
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
    IF NEW.assigned_pharma_email IS DISTINCT FROM OLD.assigned_pharma_email THEN
      RAISE EXCEPTION 'assigned_pharma_email cannot be modified';
    END IF;
    IF NEW.doctor_contact IS DISTINCT FROM OLD.doctor_contact THEN
      RAISE EXCEPTION 'doctor_contact cannot be modified';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.lock_trial_application_identity() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.lock_patient_profile_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'user_id cannot be modified';
    END IF;
    IF OLD.email IS NOT NULL AND NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'email cannot be modified';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.lock_patient_profile_identity() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_lock_patient_profile_identity ON public.patient_profiles;
CREATE TRIGGER trg_lock_patient_profile_identity
BEFORE UPDATE ON public.patient_profiles
FOR EACH ROW EXECUTE FUNCTION public.lock_patient_profile_identity();

CREATE OR REPLACE FUNCTION public.lock_patient_registration_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF OLD.user_id IS NOT NULL AND NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'user_id cannot be modified';
    END IF;
    IF OLD.email IS NOT NULL AND NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'email cannot be modified';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.lock_patient_registration_identity() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_lock_patient_registration_identity ON public.patient_registrations;
CREATE TRIGGER trg_lock_patient_registration_identity
BEFORE UPDATE ON public.patient_registrations
FOR EACH ROW EXECUTE FUNCTION public.lock_patient_registration_identity();

-- ------------------------------------------------------------------------------
-- 4. R-6: State-machine guard triggers (exact OLD -> NEW transitions & non-initiator)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_doctor_conn_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status = 'Pending' AND NEW.status NOT IN ('Approved', 'Rejected') THEN
      RAISE EXCEPTION 'Invalid transition from Pending to %', NEW.status;
    ELSIF OLD.status = 'Approved' AND NEW.status <> 'Disconnected' THEN
      RAISE EXCEPTION 'Invalid transition from Approved to %', NEW.status;
    ELSIF OLD.status IN ('Rejected', 'Disconnected') THEN
      RAISE EXCEPTION 'Cannot transition connection from terminal status %', OLD.status;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.enforce_doctor_conn_transition() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_doctor_conn_transition ON public.patient_doctor_connections;
CREATE TRIGGER trg_enforce_doctor_conn_transition
BEFORE UPDATE ON public.patient_doctor_connections
FOR EACH ROW EXECUTE FUNCTION public.enforce_doctor_conn_transition();

CREATE OR REPLACE FUNCTION public.enforce_trial_app_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_email text := lower(COALESCE(auth.jwt() ->> 'email', ''));
BEGIN
  IF NOT public.is_admin() AND NEW.status IS DISTINCT FROM OLD.status THEN
    -- Prevent doctor from self-approving if doctor_contact == pharma_email
    IF NEW.status IN ('Accepted', 'Rejected by Pharma') THEN
      IF OLD.status <> 'Pending Pharma Acceptance' THEN
        RAISE EXCEPTION 'Application must be Pending Pharma Acceptance before Pharma decision';
      END IF;
      IF lower(COALESCE(OLD.doctor_contact, '')) = caller_email THEN
        RAISE EXCEPTION 'Submitting doctor cannot make Pharma acceptance decision';
      END IF;
    ELSIF NEW.status = 'Withdrawn' THEN
      IF OLD.status NOT IN ('Pending Admin Approval', 'Pending Pharma Acceptance') THEN
        RAISE EXCEPTION 'Cannot withdraw application in status %', OLD.status;
      END IF;
    ELSE
      RAISE EXCEPTION 'Unauthorized status transition to %', NEW.status;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.enforce_trial_app_transition() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_trial_app_transition ON public.trial_applications;
CREATE TRIGGER trg_enforce_trial_app_transition
BEFORE UPDATE ON public.trial_applications
FOR EACH ROW EXECUTE FUNCTION public.enforce_trial_app_transition();

CREATE OR REPLACE FUNCTION public.enforce_collab_decision_actor()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_email text := lower(COALESCE(auth.jwt() ->> 'email', ''));
  is_cro_caller boolean := lower(COALESCE(OLD.cro_email, '')) = caller_email;
  is_pharma_caller boolean := lower(COALESCE(OLD.pharma_email, '')) = caller_email;
BEGIN
  IF NOT public.is_admin() AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status <> 'Pending' THEN
      RAISE EXCEPTION 'Cannot change collaboration status once %', OLD.status;
    END IF;
    IF NEW.status IN ('Accepted', 'Rejected') THEN
      IF lower(COALESCE(OLD.initiated_by, '')) = 'cro' AND NOT is_pharma_caller THEN
        RAISE EXCEPTION 'Only Pharma can accept or reject a CRO-initiated collaboration';
      ELSIF lower(COALESCE(OLD.initiated_by, '')) LIKE 'pharma%' AND NOT is_cro_caller THEN
        RAISE EXCEPTION 'Only CRO can accept or reject a Pharma-initiated collaboration';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.enforce_collab_decision_actor() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_collab_decision_actor ON public.cro_pharma_collaborations;
CREATE TRIGGER trg_enforce_collab_decision_actor
BEFORE UPDATE ON public.cro_pharma_collaborations
FOR EACH ROW EXECUTE FUNCTION public.enforce_collab_decision_actor();

CREATE OR REPLACE FUNCTION public.enforce_cro_invite_actor()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_email text := lower(COALESCE(auth.jwt() ->> 'email', ''));
  is_doc boolean := EXISTS (
    SELECT 1 FROM public.doctor_verifications dv
    WHERE dv.id = OLD.doctor_id AND lower(dv.email) = caller_email
  );
  is_cro boolean := EXISTS (
    SELECT 1 FROM public.cro_verifications cv
    WHERE cv.id = OLD.cro_id AND lower(cv.email) = caller_email
  );
BEGIN
  IF NOT public.is_admin() AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status <> 'Invited' THEN
      RAISE EXCEPTION 'Cannot change invitation status once %', OLD.status;
    END IF;
    IF NEW.status IN ('Accepted', 'Declined') AND NOT is_doc THEN
      RAISE EXCEPTION 'Only the invited doctor can accept or decline an invitation';
    END IF;
    IF NEW.status = 'Withdrawn' AND NOT is_cro THEN
      RAISE EXCEPTION 'Only the inviting CRO can withdraw an invitation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.enforce_cro_invite_actor() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_cro_invite_actor ON public.cro_doctor_invitations;
CREATE TRIGGER trg_enforce_cro_invite_actor
BEFORE UPDATE ON public.cro_doctor_invitations
FOR EACH ROW EXECUTE FUNCTION public.enforce_cro_invite_actor();

-- ------------------------------------------------------------------------------
-- 5. R-6: Tighten remaining RLS policies (codes, medical_docs, cro_reqs, adv_conn, recs)
-- ------------------------------------------------------------------------------

-- doctor_codes: only approved doctors (or admin)
DROP POLICY IF EXISTS "doctor_codes_insert" ON public.doctor_codes;
CREATE POLICY "doctor_codes_insert" ON public.doctor_codes
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    lower(doctor_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
    AND EXISTS (
      SELECT 1 FROM public.doctor_verifications dv
      WHERE lower(dv.email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
        AND dv.status = 'Approved'
    )
  )
);

-- patient_advocate_codes: only approved advocates (or admin)
DROP POLICY IF EXISTS "advocate_codes_insert" ON public.patient_advocate_codes;
CREATE POLICY "advocate_codes_insert" ON public.patient_advocate_codes
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    lower(advocate_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
    AND EXISTS (
      SELECT 1 FROM public.patient_advocate_verifications pav
      WHERE lower(pav.email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
        AND pav.status = 'Approved'
    )
  )
);

-- medical_documents: require approved doctor verification as well as approved connection
DROP POLICY IF EXISTS "medical_documents_select" ON public.medical_documents;
CREATE POLICY "medical_documents_select" ON public.medical_documents
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR lower(patient_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
  OR EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    JOIN public.doctor_verifications dv ON lower(dv.email) = lower(pdc.doctor_email)
    WHERE lower(pdc.patient_email) = lower(medical_documents.patient_email)
      AND lower(pdc.doctor_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
      AND pdc.status = 'Approved'
      AND dv.status = 'Approved'
  )
);

DROP POLICY IF EXISTS "medical_documents_insert" ON public.medical_documents;
CREATE POLICY "medical_documents_insert" ON public.medical_documents
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR lower(patient_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
  OR EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    JOIN public.doctor_verifications dv ON lower(dv.email) = lower(pdc.doctor_email)
    WHERE lower(pdc.patient_email) = lower(medical_documents.patient_email)
      AND lower(pdc.doctor_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
      AND pdc.status = 'Approved'
      AND dv.status = 'Approved'
  )
);

-- trial_cro_requests_insert: verify pharma_email matches trials.proposer_email
DROP POLICY IF EXISTS "trial_cro_requests_insert" ON public.trial_cro_requests;
CREATE POLICY "trial_cro_requests_insert" ON public.trial_cro_requests
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    (
      lower(pharma_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
      OR cro_id IN (
        SELECT id FROM public.cro_verifications
        WHERE lower(email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
          AND status = 'Approved'
      )
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.trials t
      WHERE t.id = trial_cro_requests.trial_id
        AND COALESCE(t.proposer_email, '') <> ''
        AND lower(t.proposer_email) <> lower(trial_cro_requests.pharma_email)
    )
  )
);

-- patient_advocate_connections_update: add patient USING status guard
DROP POLICY IF EXISTS "patient_advocate_conn_update" ON public.patient_advocate_connections;
CREATE POLICY "patient_advocate_conn_update" ON public.patient_advocate_connections
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR (
    ((SELECT auth.jwt()) ->> 'email') IS NOT NULL
    AND (
      (lower(advocate_email) = lower(((SELECT auth.jwt()) ->> 'email')) AND status = 'Pending')
      OR (lower(patient_email) = lower(((SELECT auth.jwt()) ->> 'email')) AND status IN ('Pending', 'Accepted', 'Approved'))
    )
  )
)
WITH CHECK (
  public.is_admin()
  OR (
    ((SELECT auth.jwt()) ->> 'email') IS NOT NULL
    AND (
      (lower(advocate_email) = lower(((SELECT auth.jwt()) ->> 'email')) AND status IN ('Accepted', 'Rejected'))
      OR (lower(patient_email) = lower(((SELECT auth.jwt()) ->> 'email')) AND status IN ('Disconnected', 'Rejected'))
    )
  )
);

-- advocate_doctor_recommendations_update: only sent recommendations can be responded to
DROP POLICY IF EXISTS "advocate_doctor_recs_update" ON public.advocate_doctor_recommendations;
CREATE POLICY "advocate_doctor_recs_update" ON public.advocate_doctor_recommendations
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR (
    status = 'sent'
    AND (
      lower(patient_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
      OR lower(advocate_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
    )
  )
)
WITH CHECK (
  public.is_admin()
  OR (
    lower(patient_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
    AND status IN ('accepted', 'dismissed')
  )
  OR (
    lower(advocate_email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'), ''))
    AND status IN ('sent', 'dismissed', 'withdrawn')
  )
);
