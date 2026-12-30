-- 0023_pharma_cro_auto_notifications.sql
-- Adds lightweight, non-duplicative Postgres triggers so Pharma, CRO, and Doctor
-- Notifications tabs automatically receive alerts on every workflow milestone:
--   1. CRO submits a bid -> notifies Pharma
--   2. Pharma accepts/rejects a bid -> notifies CRO
--   3. Doctor applies to CRO research -> notifies CRO
--   4. CRO rejects a doctor research application -> notifies Doctor (Accept already notified)
--   5. Admin approves/rejects a Pharma research drug -> notifies Pharma
--   6. Admin approves a Pharma public trial -> notifies Pharma
--   7. Admin forwards a verified patient to Pharma -> notifies Pharma
--   8. Pharma approves/declines a patient -> notifies Doctor

BEGIN;

-- 1. CRO submits a bid -> notify Pharma
CREATE OR REPLACE FUNCTION public.notify_pharma_on_cro_bid()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_drug_name text;
  v_cro_name text;
BEGIN
  IF NEW.status <> 'Pending' OR NEW.pharma_email IS NULL OR TRIM(NEW.pharma_email) = '' THEN
    RETURN NEW;
  END IF;

  SELECT d.drug_name INTO v_drug_name FROM public.pharma_drugs d WHERE d.id = NEW.drug_id;
  SELECT COALESCE(NULLIF(TRIM(cv.company_name), ''), NEW.cro_email) INTO v_cro_name
  FROM public.cro_verifications cv
  WHERE lower(cv.email) = lower(NEW.cro_email)
  LIMIT 1;

  INSERT INTO public.notifications (recipient_email, type, title, message, related_collaboration_id)
  VALUES (
    NEW.pharma_email,
    'cro_bid_received',
    'New CRO bid received',
    COALESCE(v_cro_name, NEW.cro_email) || ' submitted a bid for ' || COALESCE(v_drug_name, 'your drug') ||
      CASE WHEN NULLIF(TRIM(COALESCE(NEW.proposed_budget, '')), '') IS NOT NULL
        THEN ' (Budget: ' || TRIM(NEW.proposed_budget) || ')'
        ELSE ''
      END || '.',
    NEW.id
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_pharma_on_cro_bid ON public.cro_pharma_collaborations;
CREATE TRIGGER trg_notify_pharma_on_cro_bid
  AFTER INSERT ON public.cro_pharma_collaborations
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_pharma_on_cro_bid();

-- 2. Pharma accepts/rejects a bid -> notify CRO
CREATE OR REPLACE FUNCTION public.notify_cro_on_bid_decision()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_drug_name text;
BEGIN
  IF NEW.status NOT IN ('Accepted', 'Rejected')
     OR OLD.status IS NOT DISTINCT FROM NEW.status
     OR NEW.cro_email IS NULL OR TRIM(NEW.cro_email) = '' THEN
    RETURN NEW;
  END IF;

  SELECT d.drug_name INTO v_drug_name FROM public.pharma_drugs d WHERE d.id = NEW.drug_id;

  INSERT INTO public.notifications (recipient_email, type, title, message, related_collaboration_id)
  VALUES (
    NEW.cro_email,
    'cro_bid_decision',
    CASE WHEN NEW.status = 'Accepted' THEN 'CRO bid accepted' ELSE 'CRO bid closed' END,
    CASE WHEN NEW.status = 'Accepted'
      THEN 'Your proposal for ' || COALESCE(v_drug_name, 'a research drug') || ' was accepted! You can now review applying doctors.'
      ELSE 'Your proposal for ' || COALESCE(v_drug_name, 'a research drug') || ' was declined or another CRO was selected.'
    END,
    NEW.id
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_cro_on_bid_decision ON public.cro_pharma_collaborations;
CREATE TRIGGER trg_notify_cro_on_bid_decision
  AFTER UPDATE OF status ON public.cro_pharma_collaborations
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_cro_on_bid_decision();

-- 3. Doctor applies to a CRO collaboration -> notify CRO
CREATE OR REPLACE FUNCTION public.notify_cro_on_doctor_research_app()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_cro_email text;
  v_drug_name text;
BEGIN
  SELECT c.cro_email, d.drug_name
    INTO v_cro_email, v_drug_name
  FROM public.cro_pharma_collaborations c
  LEFT JOIN public.pharma_drugs d ON d.id = c.drug_id
  WHERE c.id = NEW.collaboration_id;

  IF v_cro_email IS NULL OR TRIM(v_cro_email) = '' THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (recipient_email, type, title, message, related_collaboration_id)
  VALUES (
    v_cro_email,
    'doctor_research_application',
    'New doctor application',
    COALESCE(NULLIF(TRIM(NEW.doctor_name), ''), NEW.doctor_email) || ' applied to collaborate on ' || COALESCE(v_drug_name, 'your research study') || '.',
    NEW.collaboration_id
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_cro_on_doctor_research_app ON public.cro_research_applications;
CREATE TRIGGER trg_notify_cro_on_doctor_research_app
  AFTER INSERT ON public.cro_research_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_cro_on_doctor_research_app();

-- 4. CRO rejects a doctor research application -> notify Doctor (Accept already covered)
CREATE OR REPLACE FUNCTION public.notify_doctor_on_research_app_rejected()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_drug_name text;
BEGIN
  IF NEW.status <> 'Rejected' OR OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;

  SELECT d.drug_name INTO v_drug_name
  FROM public.cro_pharma_collaborations c
  LEFT JOIN public.pharma_drugs d ON d.id = c.drug_id
  WHERE c.id = NEW.collaboration_id;

  INSERT INTO public.notifications (recipient_email, type, title, message, related_collaboration_id)
  VALUES (
    NEW.doctor_email,
    'doctor_research_decision',
    'Research application declined',
    'Your application to join ' || COALESCE(v_drug_name, 'a research collaboration') || ' was not selected.',
    NEW.collaboration_id
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_doctor_on_research_app_rejected ON public.cro_research_applications;
CREATE TRIGGER trg_notify_doctor_on_research_app_rejected
  AFTER UPDATE OF status ON public.cro_research_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_doctor_on_research_app_rejected();

-- 5. Admin approves/rejects a Pharma research drug -> notify Pharma
CREATE OR REPLACE FUNCTION public.notify_pharma_on_drug_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF OLD.status = 'Pending Approval'
     AND NEW.status IN ('Approved for Research', 'Rejected')
     AND NEW.pharma_email IS NOT NULL AND TRIM(NEW.pharma_email) <> '' THEN
    INSERT INTO public.notifications (recipient_email, type, title, message)
    VALUES (
      NEW.pharma_email,
      'drug_approval_update',
      CASE WHEN NEW.status = 'Approved for Research' THEN 'Drug approved for CRO research' ELSE 'Research drug proposal rejected' END,
      CASE WHEN NEW.status = 'Approved for Research'
        THEN COALESCE(NEW.drug_name, 'Your drug') || ' is now open for verified CRO bids.'
        ELSE COALESCE(NEW.drug_name, 'Your drug') || ' was not approved for CRO research. You may edit and resubmit.'
      END
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_pharma_on_drug_approval ON public.pharma_drugs;
CREATE TRIGGER trg_notify_pharma_on_drug_approval
  AFTER UPDATE OF status ON public.pharma_drugs
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_pharma_on_drug_approval();

-- 6. Admin approves a Pharma public trial -> notify Pharma
CREATE OR REPLACE FUNCTION public.notify_pharma_on_trial_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(OLD.approval_status, '') = 'Pending'
     AND NEW.approval_status = 'Approved'
     AND NEW.proposer_email IS NOT NULL AND TRIM(NEW.proposer_email) <> '' THEN
    INSERT INTO public.notifications (recipient_email, type, title, message)
    VALUES (
      NEW.proposer_email,
      'trial_approval_update',
      'Public trial approved',
      'Your clinical trial "' || COALESCE(NEW.title, 'Trial') || '" has been approved by Admin and is now live.'
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_pharma_on_trial_approval ON public.trials;
CREATE TRIGGER trg_notify_pharma_on_trial_approval
  AFTER UPDATE OF approval_status ON public.trials
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_pharma_on_trial_approval();

-- 7 & 8. Trial application forwarded to Pharma -> notify Pharma; Pharma decision -> notify Doctor
CREATE OR REPLACE FUNCTION public.notify_on_trial_application_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_pharma_email text;
  v_doctor_email text;
BEGIN
  IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;

  v_pharma_email := NULLIF(TRIM(COALESCE(NEW.pharma_email, NEW.assigned_pharma_email, '')), '');
  v_doctor_email := NULLIF(TRIM(COALESCE(NEW.doctor_contact, NEW.applicant_email, '')), '');

  IF NEW.status = 'Pending Pharma Acceptance' AND v_pharma_email IS NOT NULL THEN
    INSERT INTO public.notifications (recipient_email, type, title, message)
    VALUES (
      v_pharma_email,
      'patient_ready_for_pharma',
      'Admin-verified patient awaiting review',
      'A verified patient application for "' || COALESCE(NEW.trial_title, 'your trial') || '" is ready in Patient Enrollments.'
    );
  ELSIF OLD.status = 'Pending Pharma Acceptance'
     AND NEW.status IN ('Accepted', 'Rejected by Pharma')
     AND v_doctor_email IS NOT NULL THEN
    INSERT INTO public.notifications (recipient_email, type, title, message)
    VALUES (
      v_doctor_email,
      'patient_pharma_decision',
      CASE WHEN NEW.status = 'Accepted' THEN 'Patient accepted into trial' ELSE 'Patient application declined by sponsor' END,
      'Pharma has ' ||
        CASE WHEN NEW.status = 'Accepted' THEN 'accepted' ELSE 'declined' END ||
        ' your patient application for "' || COALESCE(NEW.trial_title, 'the trial') || '".'
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_trial_application_status ON public.trial_applications;
CREATE TRIGGER trg_notify_on_trial_application_status
  AFTER UPDATE OF status ON public.trial_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_trial_application_status();

COMMIT;
