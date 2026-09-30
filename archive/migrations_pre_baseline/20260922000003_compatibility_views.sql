-- ============================================================
-- Migration 3: Compatibility Views & Diagnostic Cleanup
-- ============================================================

-- Ensure required columns exist before creating views
ALTER TABLE public.pharma_verifications ADD COLUMN IF NOT EXISTS contact_person text;
ALTER TABLE public.pharma_verifications ADD COLUMN IF NOT EXISTS contact_name text;
ALTER TABLE public.cro_verifications ADD COLUMN IF NOT EXISTS contact_person text;
ALTER TABLE public.cro_verifications ADD COLUMN IF NOT EXISTS contact_name text;

ALTER TABLE public.cro_pharma_collaborations ADD COLUMN IF NOT EXISTS message text;
ALTER TABLE public.cro_pharma_collaborations ADD COLUMN IF NOT EXISTS proposal_notes text;
ALTER TABLE public.cro_pharma_collaborations ADD COLUMN IF NOT EXISTS initiated_by text DEFAULT 'CRO';

-- Unified stakeholder verifications view for frontend consumption
DROP VIEW IF EXISTS public.stakeholder_verifications CASCADE;
CREATE OR REPLACE VIEW public.stakeholder_verifications AS
SELECT id, doctor_name AS full_name, hospital_name AS organization, email, 'Doctor' AS role_type, status, created_at FROM public.doctor_verifications
UNION ALL
SELECT id, COALESCE(contact_person, contact_name, company_name) AS full_name, company_name AS organization, email, 'Pharma' AS role_type, status, created_at FROM public.pharma_verifications
UNION ALL
SELECT id, COALESCE(contact_person, contact_name, company_name) AS full_name, company_name AS organization, email, 'CRO' AS role_type, status, created_at FROM public.cro_verifications
UNION ALL
SELECT id, advocate_name AS full_name, organization, email, 'Advocate' AS role_type, status, created_at FROM public.patient_advocate_verifications;

-- CRO Pharma collaboration details view
DROP VIEW IF EXISTS public.cro_pharma_collaboration_details CASCADE;
CREATE OR REPLACE VIEW public.cro_pharma_collaboration_details AS
SELECT c.id, c.drug_id, c.pharma_email, c.cro_email,
       c.initiated_by,
       COALESCE(c.message, c.proposal_notes) AS message,
       COALESCE(c.proposal_notes, c.message) AS proposal_notes,
       c.status, c.created_at,
       d.drug_name, d.target_indication, d.phase, d.company_name, d.therapeutic_area
FROM public.cro_pharma_collaborations c
LEFT JOIN public.pharma_drugs d ON c.drug_id = d.id;

-- Drop security definer function that leaks table policies
DROP FUNCTION IF EXISTS public.get_table_policies(text);
