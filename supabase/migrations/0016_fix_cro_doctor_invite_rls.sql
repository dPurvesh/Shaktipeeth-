-- 0016_fix_cro_doctor_invite_rls.sql
-- Fixes cro_doctor_invitations_insert failing for every real CRO because CROs cannot
-- SELECT from doctor_verifications under strict RLS. Uses a boolean-only SECURITY DEFINER
-- helper (exposes zero PII) so CROs can invite Approved doctors without opening doctor_verifications.

BEGIN;

CREATE OR REPLACE FUNCTION public.is_approved_doctor_id(p_doctor_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.doctor_verifications dv
    WHERE dv.id = p_doctor_id
      AND dv.status = 'Approved'
  );
$$;

REVOKE ALL ON FUNCTION public.is_approved_doctor_id(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_approved_doctor_id(uuid) TO authenticated;

DROP POLICY IF EXISTS cro_doctor_invitations_insert ON public.cro_doctor_invitations;
CREATE POLICY cro_doctor_invitations_insert
  ON public.cro_doctor_invitations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      cro_id IN (
        SELECT cro_verifications.id
        FROM public.cro_verifications
        WHERE lower(cro_verifications.email) = lower(COALESCE(((SELECT auth.jwt()) ->> 'email'::text), ''))
          AND cro_verifications.status = 'Approved'
      )
      AND EXISTS (
        SELECT 1
        FROM public.trial_cro_assignments a
        WHERE a.trial_id = cro_doctor_invitations.trial_id
          AND a.cro_id = cro_doctor_invitations.cro_id
          AND a.status = 'Active'
      )
      AND public.is_approved_doctor_id(cro_doctor_invitations.doctor_id)
    )
  );

COMMIT;
