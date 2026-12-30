-- 0019_advocate_polish.sql
-- 1. Allows verified Patient Advocates to disconnect already-accepted connections
--    (matching Doctors on patient_doctor_conn_update).
-- 2. Adds privacy-safe get_my_advocate_connections() RPC so Patients see their
--    connected Advocate's name and organization (without exposing phone/certs/docs).
-- 3. Cleans up orphaned E2E_TEST_advocate@test.com synthetic test records.

BEGIN;

DROP POLICY IF EXISTS patient_advocate_conn_update ON public.patient_advocate_connections;
CREATE POLICY patient_advocate_conn_update
  ON public.patient_advocate_connections
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR (
      (((SELECT auth.jwt()) ->> 'email'::text) IS NOT NULL)
      AND (
        (
          lower(advocate_email) = lower(((SELECT auth.jwt()) ->> 'email'::text))
          AND status = ANY (ARRAY['Pending'::text, 'Accepted'::text, 'Approved'::text])
        )
        OR (
          lower(patient_email) = lower(((SELECT auth.jwt()) ->> 'email'::text))
          AND status = ANY (ARRAY['Pending'::text, 'Accepted'::text, 'Approved'::text])
        )
      )
    )
  )
  WITH CHECK (
    public.is_admin()
    OR (
      (((SELECT auth.jwt()) ->> 'email'::text) IS NOT NULL)
      AND (
        (
          lower(advocate_email) = lower(((SELECT auth.jwt()) ->> 'email'::text))
          AND status = ANY (ARRAY['Accepted'::text, 'Rejected'::text, 'Disconnected'::text])
        )
        OR (
          lower(patient_email) = lower(((SELECT auth.jwt()) ->> 'email'::text))
          AND status = ANY (ARRAY['Disconnected'::text, 'Rejected'::text])
        )
      )
    )
  );

CREATE OR REPLACE FUNCTION public.get_my_advocate_connections()
RETURNS TABLE (
  id uuid,
  advocate_email text,
  advocate_name text,
  organization text,
  status text,
  created_at timestamptz,
  consent_expires_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    pac.id,
    pac.advocate_email,
    COALESCE(NULLIF(TRIM(pav.advocate_name), ''), pac.advocate_email) AS advocate_name,
    COALESCE(NULLIF(TRIM(pav.organization), ''), NULLIF(TRIM(pav.org_affiliation), ''), '') AS organization,
    pac.status,
    pac.created_at,
    pac.consent_expires_at
  FROM public.patient_advocate_connections pac
  LEFT JOIN public.patient_advocate_verifications pav
    ON lower(pav.email) = lower(pac.advocate_email)
   AND pav.status = 'Approved'
  WHERE auth.uid() IS NOT NULL
    AND ((SELECT auth.jwt()) ->> 'email'::text) IS NOT NULL
    AND lower(pac.patient_email) = lower(((SELECT auth.jwt()) ->> 'email'::text))
  ORDER BY pac.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.get_my_advocate_connections() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_advocate_connections() TO authenticated;

-- Remove synthetic September 2026 E2E test rows for E2E_TEST_advocate@test.com
DELETE FROM public.advocate_doctor_recommendations
WHERE lower(advocate_email) = lower('E2E_TEST_advocate@test.com');

DELETE FROM public.patient_advocate_connections
WHERE lower(advocate_email) = lower('E2E_TEST_advocate@test.com');

DELETE FROM public.patient_advocate_codes
WHERE lower(advocate_email) = lower('E2E_TEST_advocate@test.com');

COMMIT;
