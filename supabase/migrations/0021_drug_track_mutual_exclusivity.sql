-- 0021_drug_track_mutual_exclusivity.sql
-- Enforces strict one-track-per-drug mutual exclusivity between:
--   1. Public Clinical Trial (trials.approval_status IN ('Pending', 'Approved'))
--   2. CRO Research Track (pharma_drugs.status IN ('Pending Approval', 'Approved for Research'))
-- Also resets the single live conflicting test drug (PulmoCure-101 / TRIAL-LFTVWJ)
-- back to a plain saved drug (status = 'Active', zero downstream records lost).

BEGIN;

-- 1. Safely reset PulmoCure-101 back to a saved drug (only if no downstream records exist)
DELETE FROM public.trials t
WHERE t.id = 'TRIAL-LFTVWJ'
  AND t.approval_status = 'Pending'
  AND NOT EXISTS (
    SELECT 1 FROM public.trial_applications ta WHERE ta.trial_id = t.id
  );

UPDATE public.pharma_drugs d
SET status = 'Active'
WHERE d.drug_name = 'PulmoCure-101'
  AND d.status = 'Pending Approval'
  AND NOT EXISTS (
    SELECT 1 FROM public.cro_pharma_collaborations c WHERE c.drug_id = d.id
  );

-- 2. Trigger on trials: block Pending/Approved trial when drug is already on Research track
CREATE OR REPLACE FUNCTION public.enforce_trial_drug_track()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.drug_id IS NOT NULL
     AND COALESCE(NEW.approval_status, 'Pending') IN ('Pending', 'Approved')
     AND EXISTS (
       SELECT 1
       FROM public.pharma_drugs d
       WHERE d.id = NEW.drug_id
         AND d.status IN ('Pending Approval', 'Approved for Research')
     ) THEN
    RAISE EXCEPTION 'This drug is already on the CRO Research track and cannot be proposed as a Public Trial at the same time.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_trial_drug_track ON public.trials;
CREATE TRIGGER trg_enforce_trial_drug_track
  BEFORE INSERT OR UPDATE OF drug_id, approval_status
  ON public.trials
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_trial_drug_track();

-- 3. Trigger on pharma_drugs: block Pending Approval/Approved for Research when drug already has a Pending/Approved trial
CREATE OR REPLACE FUNCTION public.enforce_drug_research_track()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status IN ('Pending Approval', 'Approved for Research')
     AND EXISTS (
       SELECT 1
       FROM public.trials t
       WHERE t.drug_id = NEW.id
         AND COALESCE(t.approval_status, 'Pending') IN ('Pending', 'Approved')
     ) THEN
    RAISE EXCEPTION 'This drug is already submitted as a Public Trial and cannot be proposed for CRO Research at the same time.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_drug_research_track ON public.pharma_drugs;
CREATE TRIGGER trg_enforce_drug_research_track
  BEFORE UPDATE OF status
  ON public.pharma_drugs
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_drug_research_track();

COMMIT;
