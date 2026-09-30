-- ==============================================================================
-- Migration: 0003_research_track_hardening.sql
-- Research Track Hardening: Bid Uniqueness & Doctor Acceptance Notifications
-- ==============================================================================

-- 1. Prevent duplicate bids by the same CRO on the same drug
CREATE UNIQUE INDEX IF NOT EXISTS uq_cro_pharma_collab_drug_cro
ON public.cro_pharma_collaborations(drug_id, lower(cro_email));

-- 2. Trigger Function: Notify Doctor when CRO accepts their research application
CREATE OR REPLACE FUNCTION public.notify_doctor_on_research_app_accepted()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_drug_name text;
  v_cro_name text;
BEGIN
  -- Only fire when status transitions to 'Accepted'
  IF NEW.status = 'Accepted' AND (OLD.status IS DISTINCT FROM 'Accepted') THEN
    -- Look up drug name and CRO name from collaboration
    SELECT 
      d.drug_name,
      COALESCE(cro.company_name, cro.contact_name, c.cro_email)
    INTO v_drug_name, v_cro_name
    FROM public.cro_pharma_collaborations c
    JOIN public.pharma_drugs d ON c.drug_id = d.id
    LEFT JOIN public.cro_verifications cro ON lower(c.cro_email) = lower(cro.email)
    WHERE c.id = NEW.collaboration_id
    LIMIT 1;

    IF v_drug_name IS NULL THEN
      v_drug_name := 'Investigational Drug';
    END IF;

    IF v_cro_name IS NULL THEN
      v_cro_name := 'the CRO research operations team';
    END IF;

    -- Insert notification for the accepted doctor (idempotent check)
    IF NOT EXISTS (
      SELECT 1 FROM public.notifications
      WHERE lower(recipient_email) = lower(NEW.doctor_email)
        AND related_collaboration_id = NEW.collaboration_id
        AND type = 'application_status'
    ) THEN
      INSERT INTO public.notifications (
        recipient_email,
        type,
        title,
        message,
        related_collaboration_id,
        read,
        created_at
      ) VALUES (
        lower(NEW.doctor_email),
        'application_status',
        'Research Application Accepted',
        format('Your application to join the clinical research investigator team for %s has been accepted by %s.', v_drug_name, v_cro_name),
        NEW.collaboration_id,
        false,
        now()
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Revoke public execution to ensure execution only through trigger context
REVOKE EXECUTE ON FUNCTION public.notify_doctor_on_research_app_accepted() FROM PUBLIC, anon, authenticated;

-- 3. Trigger definition on cro_research_applications
DROP TRIGGER IF EXISTS trg_notify_doctor_on_research_app_accepted ON public.cro_research_applications;
CREATE TRIGGER trg_notify_doctor_on_research_app_accepted
AFTER UPDATE OF status ON public.cro_research_applications
FOR EACH ROW
WHEN (NEW.status = 'Accepted' AND (OLD.status IS DISTINCT FROM 'Accepted'))
EXECUTE FUNCTION public.notify_doctor_on_research_app_accepted();
