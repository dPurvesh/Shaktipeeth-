-- 0024_cro_bid_withdraw_and_edit.sql
-- Allows verified CROs to withdraw (DELETE) their own Pending CRO-initiated bids
-- before Pharma makes a decision. Admins retain full delete access.

BEGIN;

DROP POLICY IF EXISTS cro_pharma_collab_delete_admin ON public.cro_pharma_collaborations;
CREATE POLICY cro_pharma_collab_delete
  ON public.cro_pharma_collaborations
  FOR DELETE
  TO authenticated
  USING (
    public.is_admin()
    OR (
      (((SELECT auth.jwt()) ->> 'email'::text) IS NOT NULL)
      AND lower(cro_email) = lower(((SELECT auth.jwt()) ->> 'email'::text))
      AND status = 'Pending'::text
      AND lower(COALESCE(initiated_by, '')) = 'cro'
    )
  );

COMMIT;
