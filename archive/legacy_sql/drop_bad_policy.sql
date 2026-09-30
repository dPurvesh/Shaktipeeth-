-- Final fix for the cro_verifications infinite recursion
-- Drops the rogue policy that was causing the loop!

DROP POLICY IF EXISTS "Pharma can view CRO applicants" ON public.cro_verifications;
