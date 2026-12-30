-- 0018_fix_patient_connection_rls.sql
-- Fixes patient_advocate_conn_insert and patient_doctor_conn_insert failing with 42501
-- ("new row violates row-level security policy") for real Patients because Patients cannot
-- SELECT other users' rows from patient_advocate_verifications or doctor_verifications.
-- Uses boolean-only SECURITY DEFINER helpers (same pattern as 0016_fix_cro_doctor_invite_rls.sql)
-- that expose zero PII and guard against unauthenticated callers.

BEGIN;

CREATE OR REPLACE FUNCTION public.is_approved_advocate_email(p_email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.patient_advocate_verifications pav
    WHERE lower(pav.email) = lower(COALESCE(p_email, ''))
      AND pav.status = 'Approved'
  );
$$;

REVOKE ALL ON FUNCTION public.is_approved_advocate_email(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_approved_advocate_email(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.is_approved_doctor_email(p_email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.doctor_verifications dv
    WHERE lower(dv.email) = lower(COALESCE(p_email, ''))
      AND dv.status = 'Approved'
  );
$$;

REVOKE ALL ON FUNCTION public.is_approved_doctor_email(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_approved_doctor_email(text) TO authenticated;

DROP POLICY IF EXISTS patient_advocate_conn_insert ON public.patient_advocate_connections;
CREATE POLICY patient_advocate_conn_insert
  ON public.patient_advocate_connections
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      (((SELECT auth.jwt()) ->> 'email'::text) IS NOT NULL)
      AND (COALESCE(status, 'Pending'::text) = 'Pending'::text)
      AND (lower(patient_email) = lower(((SELECT auth.jwt()) ->> 'email'::text)))
      AND public.is_approved_advocate_email(patient_advocate_connections.advocate_email)
    )
  );

DROP POLICY IF EXISTS patient_doctor_conn_insert ON public.patient_doctor_connections;
CREATE POLICY patient_doctor_conn_insert
  ON public.patient_doctor_connections
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      (((SELECT auth.jwt()) ->> 'email'::text) IS NOT NULL)
      AND (COALESCE(status, 'Pending'::text) = 'Pending'::text)
      AND (lower(patient_email) = lower(((SELECT auth.jwt()) ->> 'email'::text)))
      AND public.is_approved_doctor_email(patient_doctor_connections.doctor_email)
    )
  );

COMMIT;
