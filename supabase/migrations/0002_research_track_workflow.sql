-- ==============================================================================
-- Migration: 0002_research_track_workflow.sql
-- Research Track (Model A): Bidding, Auto-Notifications, and Doctor Applications
-- ==============================================================================

-- 1. Table schema & constraints for notifications
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS related_collaboration_id uuid REFERENCES public.cro_pharma_collaborations(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS notifications_collab_idx ON public.notifications(related_collaboration_id);

-- 2. Table schema & constraints for cro_research_applications
ALTER TABLE public.cro_research_applications
  ADD COLUMN IF NOT EXISTS doctor_name text,
  ADD COLUMN IF NOT EXISTS specialization text,
  ADD COLUMN IF NOT EXISTS hospital_name text,
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'Pending',
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Foreign key relationship to cro_pharma_collaborations
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'cro_research_applications_collaboration_id_fkey'
  ) THEN
    ALTER TABLE public.cro_research_applications
      ADD CONSTRAINT cro_research_applications_collaboration_id_fkey
      FOREIGN KEY (collaboration_id) REFERENCES public.cro_pharma_collaborations(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Enforce exactly one application per doctor per collaboration
CREATE UNIQUE INDEX IF NOT EXISTS uq_cro_research_apps_collab_doctor 
ON public.cro_research_applications(collaboration_id, lower(doctor_email));

-- 3. Strict Row Level Security on cro_research_applications
ALTER TABLE public.cro_research_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Approved doctors can apply to research" ON public.cro_research_applications;
CREATE POLICY "Approved doctors can apply to research"
ON public.cro_research_applications FOR INSERT
WITH CHECK (
  lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  AND EXISTS (
    SELECT 1 FROM public.doctor_verifications dv
    WHERE lower(dv.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND dv.status = 'Approved'
  )
);

DROP POLICY IF EXISTS "Doctors can view own applications" ON public.cro_research_applications;
CREATE POLICY "Doctors can view own applications"
ON public.cro_research_applications FOR SELECT
USING (
  lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
);

DROP POLICY IF EXISTS "CROs can view applications for their collaborations" ON public.cro_research_applications;
CREATE POLICY "CROs can view applications for their collaborations"
ON public.cro_research_applications FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.cro_pharma_collaborations c
    WHERE c.id = cro_research_applications.collaboration_id
      AND lower(c.cro_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
);

DROP POLICY IF EXISTS "CROs can update applications for their collaborations" ON public.cro_research_applications;
CREATE POLICY "CROs can update applications for their collaborations"
ON public.cro_research_applications FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.cro_pharma_collaborations c
    WHERE c.id = cro_research_applications.collaboration_id
      AND lower(c.cro_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.cro_pharma_collaborations c
    WHERE c.id = cro_research_applications.collaboration_id
      AND lower(c.cro_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
);

DROP POLICY IF EXISTS "Pharma can view applications for their collaborations" ON public.cro_research_applications;
CREATE POLICY "Pharma can view applications for their collaborations"
ON public.cro_research_applications FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.cro_pharma_collaborations c
    WHERE c.id = cro_research_applications.collaboration_id
      AND lower(c.pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
);

DROP POLICY IF EXISTS "Admin full access to research applications" ON public.cro_research_applications;
CREATE POLICY "Admin full access to research applications"
ON public.cro_research_applications FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 4. Allow approved doctors to query accepted collaborations
DROP POLICY IF EXISTS "Approved doctors can view accepted research collaborations" ON public.cro_pharma_collaborations;
CREATE POLICY "Approved doctors can view accepted research collaborations"
ON public.cro_pharma_collaborations FOR SELECT
USING (
  status = 'Accepted'
  AND EXISTS (
    SELECT 1 FROM public.doctor_verifications dv
    WHERE lower(dv.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND dv.status = 'Approved'
  )
);

-- Allow authenticated users to view approved stakeholder verification names
DROP POLICY IF EXISTS "Authenticated users can view approved CRO verifications" ON public.cro_verifications;
CREATE POLICY "Authenticated users can view approved CRO verifications"
ON public.cro_verifications FOR SELECT
USING (status = 'Approved');

DROP POLICY IF EXISTS "Authenticated users can view approved Pharma verifications" ON public.pharma_verifications;
CREATE POLICY "Authenticated users can view approved Pharma verifications"
ON public.pharma_verifications FOR SELECT
USING (status = 'Approved');

-- 5. Secure View for Doctors with security_invoker = true (Hides budget)
DROP VIEW IF EXISTS public.doctor_research_opportunities CASCADE;
CREATE VIEW public.doctor_research_opportunities WITH (security_invoker = true) AS
SELECT 
  c.id AS collaboration_id,
  c.drug_id,
  c.cro_email,
  COALESCE(cro.company_name, cro.contact_name, c.cro_email) AS cro_company_name,
  c.pharma_email,
  COALESCE(p.company_name, p.contact_name, c.pharma_email) AS pharma_company_name,
  c.number_of_doctors,
  c.status,
  c.created_at,
  d.drug_name,
  d.therapeutic_area,
  d.phase,
  d.target_indication,
  d.mechanism_of_action,
  d.description AS drug_description
FROM public.cro_pharma_collaborations c
JOIN public.pharma_drugs d ON c.drug_id = d.id
LEFT JOIN public.cro_verifications cro ON lower(c.cro_email) = lower(cro.email)
LEFT JOIN public.pharma_verifications p ON lower(c.pharma_email) = lower(p.email)
WHERE c.status = 'Accepted';

REVOKE SELECT ON public.doctor_research_opportunities FROM anon;
GRANT SELECT ON public.doctor_research_opportunities TO authenticated;

-- 6. Trigger: Auto-reject competing CRO bids on same drug when one is accepted
CREATE OR REPLACE FUNCTION public.reject_competing_cro_bids_on_accept()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status = 'Accepted' AND (OLD.status IS DISTINCT FROM 'Accepted') THEN
    UPDATE public.cro_pharma_collaborations
    SET status = 'Rejected'
    WHERE drug_id = NEW.drug_id
      AND id <> NEW.id
      AND status = 'Pending';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reject_competing_cro_bids_on_accept() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_reject_competing_cro_bids ON public.cro_pharma_collaborations;
CREATE TRIGGER trg_reject_competing_cro_bids
AFTER UPDATE OF status ON public.cro_pharma_collaborations
FOR EACH ROW
WHEN (NEW.status = 'Accepted' AND (OLD.status IS DISTINCT FROM 'Accepted'))
EXECUTE FUNCTION public.reject_competing_cro_bids_on_accept();

-- 7. Trigger: Auto-notify all approved doctors on collaboration acceptance
CREATE OR REPLACE FUNCTION public.notify_doctors_on_cro_accepted()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_drug_name text;
  v_cro_name text;
  v_doc record;
BEGIN
  -- Only fire when status transitions to 'Accepted'
  IF NEW.status = 'Accepted' AND (OLD.status IS DISTINCT FROM 'Accepted') THEN
    SELECT drug_name INTO v_drug_name
    FROM public.pharma_drugs
    WHERE id = NEW.drug_id;

    IF v_drug_name IS NULL THEN
      v_drug_name := 'Investigational Drug';
    END IF;

    SELECT COALESCE(company_name, contact_name, NEW.cro_email) INTO v_cro_name
    FROM public.cro_verifications
    WHERE lower(email) = lower(NEW.cro_email)
    LIMIT 1;

    IF v_cro_name IS NULL THEN
      v_cro_name := NEW.cro_email;
    END IF;

    -- Insert notification for every Approved doctor (idempotent check via related_collaboration_id)
    FOR v_doc IN 
      SELECT email FROM public.doctor_verifications WHERE status = 'Approved'
    LOOP
      IF NOT EXISTS (
        SELECT 1 FROM public.notifications
        WHERE lower(recipient_email) = lower(v_doc.email)
          AND related_collaboration_id = NEW.id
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
          lower(v_doc.email),
          'research_opportunity',
          'New Research Opportunity',
          format('A new research opportunity for %s is now open with %s. You can apply to participate as an investigator.', v_drug_name, v_cro_name),
          NEW.id,
          false,
          now()
        );
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.notify_doctors_on_cro_accepted() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_notify_doctors_on_cro_accepted ON public.cro_pharma_collaborations;
CREATE TRIGGER trg_notify_doctors_on_cro_accepted
AFTER UPDATE OF status ON public.cro_pharma_collaborations
FOR EACH ROW
WHEN (NEW.status = 'Accepted' AND (OLD.status IS DISTINCT FROM 'Accepted'))
EXECUTE FUNCTION public.notify_doctors_on_cro_accepted();
