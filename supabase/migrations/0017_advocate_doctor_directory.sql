-- 0017_advocate_doctor_directory.sql
-- Adds a privacy-safe directory RPC so verified Approved Patient Advocates (and Admins)
-- can browse Approved doctors grouped by specialization and recommend them with one click.
-- Never exposes doctor email, phone, NMC/NMR number, or verification documents.

BEGIN;

CREATE OR REPLACE FUNCTION public.is_approved_advocate()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.patient_advocate_verifications pav
    WHERE LOWER(pav.email) = LOWER(COALESCE((auth.jwt() ->> 'email'::text), ''))
      AND pav.status = 'Approved'
  );
$$;

REVOKE ALL ON FUNCTION public.is_approved_advocate() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_approved_advocate() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_advocate_doctor_directory()
RETURNS TABLE (
  doctor_id uuid,
  doctor_name text,
  hospital_name text,
  specialization text,
  city text,
  state text,
  doctor_code text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT (public.is_admin() OR public.is_approved_advocate()) THEN
    RAISE EXCEPTION 'Only approved Patient Advocates and Admins can access the referral directory.';
  END IF;

  RETURN QUERY
  SELECT
    dv.id AS doctor_id,
    TRIM(COALESCE(dv.doctor_name, 'Doctor')) AS doctor_name,
    TRIM(COALESCE(dv.hospital_name, '')) AS hospital_name,
    TRIM(COALESCE(dv.specialization, 'General Oncology')) AS specialization,
    TRIM(COALESCE(dv.city, '')) AS city,
    TRIM(COALESCE(dv.state, '')) AS state,
    dc.doctor_code AS doctor_code
  FROM public.doctor_verifications dv
  LEFT JOIN public.doctor_codes dc
    ON LOWER(dc.doctor_email) = LOWER(dv.email)
  WHERE dv.status = 'Approved'
  ORDER BY LOWER(TRIM(COALESCE(dv.specialization, 'General Oncology'))), LOWER(TRIM(COALESCE(dv.doctor_name, '')));
END;
$$;

REVOKE ALL ON FUNCTION public.get_advocate_doctor_directory() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_advocate_doctor_directory() TO authenticated;

COMMIT;
