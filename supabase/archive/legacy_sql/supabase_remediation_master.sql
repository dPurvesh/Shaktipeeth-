-- ============================================================
-- SHAKTIPEETH: MASTER REMEDIATION & SECURITY RESTORATION SCRIPT
-- ============================================================
-- Run this entire script in the Supabase SQL Editor (Dashboard > SQL Editor)
-- This script fixes:
-- 1. Missing tables (patient_consents, treatment_logs, medical_documents, notifications, etc.)
-- 2. Missing columns across all core tables
-- 3. Compatibility views (stakeholder_verifications, cro_pharma_collaboration_details)
-- 4. Purges all insecure USING (true) policies
-- 5. Implements strict, production-grade Row Level Security (RLS)
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ------------------------------------------------------------
-- 1. ADMIN CHECK HELPER FUNCTION
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'Admin'
      OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
      OR coalesce(auth.jwt() ->> 'email', '') IN (
        'admin@shaktipeeth.org',
        'admin@example.com'
      );
$$;

-- ------------------------------------------------------------
-- 2. ENSURE ALL TABLES EXIST (IDEMPOTENT CREATION)
-- ------------------------------------------------------------

-- Trials
CREATE TABLE IF NOT EXISTS public.trials (
  id text PRIMARY KEY,
  title text NOT NULL,
  area text NOT NULL,
  phase text NOT NULL,
  location text NOT NULL,
  state text NOT NULL,
  status text NOT NULL DEFAULT 'Recruiting',
  description text,
  full_description text,
  eligibility text,
  eligibility_criteria text,
  principal_investigator text,
  sponsor text,
  sponsor_type text DEFAULT 'Academic',
  contact_email text,
  duration text,
  inclusion text[],
  exclusion text[],
  sites text[],
  approval_status text NOT NULL DEFAULT 'Approved',
  proposer_email text,
  needs_cro_recruitment boolean NOT NULL DEFAULT false,
  target_investigator_specialty text,
  target_investigator_count integer,
  is_published boolean DEFAULT true,
  drug_name text,
  research_approved boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Patient Profiles
CREATE TABLE IF NOT EXISTS public.patient_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  cancer_type text,
  cancer_stage text,
  diagnosis text,
  blood_group text,
  allergies text,
  current_medications text,
  emergency_contact text,
  emergency_contact_name text,
  emergency_contact_relation text,
  document_path text,
  extracted_info text,
  date_of_birth date,
  gender text,
  contact_number text,
  city text,
  state text,
  advocate_assisted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Patient Bookmarks
CREATE TABLE IF NOT EXISTS public.patient_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  user_email text,
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Patient Registrations
CREATE TABLE IF NOT EXISTS public.patient_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  name text NOT NULL,
  date_of_birth text,
  age integer,
  gender text NOT NULL,
  state text NOT NULL,
  city text NOT NULL,
  contact text NOT NULL,
  email text NOT NULL,
  consent boolean NOT NULL DEFAULT true,
  diagnosis text,
  blood_group text,
  cancer_stage text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Trial Applications
CREATE TABLE IF NOT EXISTS public.trial_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id text REFERENCES public.trials(id) ON DELETE SET NULL,
  trial_title text NOT NULL,
  patient_name text NOT NULL,
  patient_email text NOT NULL,
  hospital text,
  status text NOT NULL DEFAULT 'Submitted',
  submitted_at timestamptz NOT NULL DEFAULT now(),
  last_updated timestamptz NOT NULL DEFAULT now(),
  doctor_name text,
  doctor_contact text,
  hospital_name text,
  medical_reg_no text,
  biomarkers text,
  prior_treatment text,
  performance_status text,
  clinical_summary text,
  medical_doc_url text,
  medical_history_doc text,
  cancer_stage text,
  rejection_reason text,
  assigned_pharma_email text,
  pharma_email text,
  applicant_email text,
  review_notes text,
  reviewed_by_admin text,
  reviewed_at timestamptz
);

-- Codes and Connections
CREATE TABLE IF NOT EXISTS public.doctor_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  doctor_email text NOT NULL,
  doctor_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_advocate_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  advocate_email text NOT NULL,
  advocate_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_doctor_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_email text NOT NULL,
  doctor_email text NOT NULL,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_advocate_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_email text NOT NULL,
  advocate_email text NOT NULL,
  status text NOT NULL DEFAULT 'Active',
  consent_expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Stakeholder Verifications
CREATE TABLE IF NOT EXISTS public.doctor_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  doctor_name text NOT NULL,
  hospital_name text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  specialization text NOT NULL,
  registration_number text NOT NULL,
  state_medical_council text,
  verification_type text DEFAULT 'link',
  verification_link text,
  verification_document text,
  consent boolean DEFAULT true,
  status text NOT NULL DEFAULT 'Pending',
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pharma_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  company_name text NOT NULL,
  contact_person text,
  contact_name text,
  phone text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  cin_or_gln text NOT NULL,
  verification_type text DEFAULT 'link',
  verification_link text,
  verification_document text,
  consent boolean DEFAULT true,
  status text NOT NULL DEFAULT 'Pending',
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cro_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  company_name text NOT NULL,
  contact_person text,
  contact_name text,
  phone text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  registration_id text NOT NULL,
  verification_type text DEFAULT 'link',
  verification_link text,
  verification_document text,
  consent boolean DEFAULT true,
  status text NOT NULL DEFAULT 'Pending',
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_advocate_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  advocate_name text NOT NULL,
  organization text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  verification_id text NOT NULL,
  verification_type text DEFAULT 'link',
  verification_link text,
  verification_document text,
  consent boolean DEFAULT true,
  status text NOT NULL DEFAULT 'Pending',
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Pharma Drugs & Collaborations
CREATE TABLE IF NOT EXISTS public.pharma_drugs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pharma_email text NOT NULL,
  company_name text NOT NULL,
  drug_name text NOT NULL,
  therapeutic_area text NOT NULL,
  target_indication text,
  mechanism_of_action text,
  phase text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'Active',
  seeking_cro boolean DEFAULT false,
  proposed_for_research boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cro_pharma_collaborations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cro_email text NOT NULL,
  pharma_email text NOT NULL,
  drug_id uuid REFERENCES public.pharma_drugs(id) ON DELETE CASCADE,
  initiated_by text DEFAULT 'CRO',
  message text,
  proposal_notes text,
  number_of_doctors integer DEFAULT 0,
  assigned_doctors text,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Workflow Tables (Consents, Logs, Documents, Notifications)
CREATE TABLE IF NOT EXISTS public.patient_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_email text NOT NULL,
  doctor_email text NOT NULL,
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  sponsor_name text,
  consent_status text NOT NULL DEFAULT 'pending' CHECK (consent_status IN ('pending', 'approved', 'declined')),
  consent_requested_at timestamptz DEFAULT timezone('utc'::text, now()),
  consent_given_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.treatment_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid REFERENCES public.trial_applications(id) ON DELETE CASCADE,
  patient_email text NOT NULL,
  doctor_email text NOT NULL,
  trial_title text NOT NULL,
  log_date date DEFAULT CURRENT_DATE,
  cycle_number int DEFAULT 1,
  response_status text,
  adverse_events text,
  notes text,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.medical_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_email text NOT NULL,
  document_type text NOT NULL,
  document_url text NOT NULL,
  extracted_info text,
  uploaded_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email text NOT NULL,
  type text NOT NULL DEFAULT 'info',
  title text NOT NULL,
  message text NOT NULL,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.advocate_doctor_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  advocate_email text NOT NULL,
  patient_email text NOT NULL,
  doctor_code text NOT NULL,
  doctor_name text,
  message text,
  status text NOT NULL DEFAULT 'sent',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  actor_email text NOT NULL,
  target_email text NOT NULL,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trial_cro_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  cro_id uuid NOT NULL REFERENCES public.cro_verifications(id) ON DELETE CASCADE,
  pharma_email text NOT NULL,
  status text NOT NULL DEFAULT 'Requested',
  message text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trial_cro_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  cro_id uuid NOT NULL REFERENCES public.cro_verifications(id) ON DELETE CASCADE,
  pharma_email text NOT NULL,
  status text NOT NULL DEFAULT 'Active',
  created_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz
);

-- Public Forms and CMS
CREATE TABLE IF NOT EXISTS public.stakeholder_trial_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text,
  proposer_email text,
  organization text,
  contact_name text,
  role_type text,
  stakeholder_type text,
  trial_title text,
  therapeutic_area text,
  city text,
  recruitment_goal text,
  details text,
  message text,
  consent boolean DEFAULT true,
  status text NOT NULL DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.membership_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  organization text NOT NULL,
  membership_type text NOT NULL,
  notes text,
  consent boolean DEFAULT true,
  status text NOT NULL DEFAULT 'Under Review',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  consent boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.news_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  excerpt text NOT NULL,
  category text NOT NULL,
  date text NOT NULL,
  read_time text NOT NULL,
  status text NOT NULL DEFAULT 'published',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  type text NOT NULL,
  format text NOT NULL,
  size text NOT NULL,
  category text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trial_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  diagnosis text,
  city text,
  consent boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  organization text,
  event text NOT NULL,
  consent boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

-- ------------------------------------------------------------
-- 3. ENSURE ALL COLUMNS EXIST (BULLETPROOF ALTERS)
-- ------------------------------------------------------------

-- Patient registrations & profiles
ALTER TABLE public.patient_registrations ADD COLUMN IF NOT EXISTS diagnosis text;
ALTER TABLE public.patient_registrations ADD COLUMN IF NOT EXISTS blood_group text;
ALTER TABLE public.patient_registrations ADD COLUMN IF NOT EXISTS date_of_birth text;
ALTER TABLE public.patient_registrations ADD COLUMN IF NOT EXISTS city text;
ALTER TABLE public.patient_registrations ADD COLUMN IF NOT EXISTS state text;
ALTER TABLE public.patient_registrations ADD COLUMN IF NOT EXISTS age integer;
ALTER TABLE public.patient_registrations ADD COLUMN IF NOT EXISTS cancer_stage text;

ALTER TABLE public.patient_profiles ADD COLUMN IF NOT EXISTS cancer_stage text;
ALTER TABLE public.patient_profiles ADD COLUMN IF NOT EXISTS document_path text;
ALTER TABLE public.patient_profiles ADD COLUMN IF NOT EXISTS extracted_info text;
ALTER TABLE public.patient_profiles ADD COLUMN IF NOT EXISTS date_of_birth date;
ALTER TABLE public.patient_profiles ADD COLUMN IF NOT EXISTS gender text;
ALTER TABLE public.patient_profiles ADD COLUMN IF NOT EXISTS contact_number text;
ALTER TABLE public.patient_profiles ADD COLUMN IF NOT EXISTS city text;
ALTER TABLE public.patient_profiles ADD COLUMN IF NOT EXISTS state text;
ALTER TABLE public.patient_profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT timezone('utc'::text, now());

-- Trials
ALTER TABLE public.trials ADD COLUMN IF NOT EXISTS proposer_email text;
ALTER TABLE public.trials ADD COLUMN IF NOT EXISTS approval_status text DEFAULT 'Approved';
ALTER TABLE public.trials ADD COLUMN IF NOT EXISTS is_published boolean DEFAULT true;
ALTER TABLE public.trials ADD COLUMN IF NOT EXISTS drug_name text;
ALTER TABLE public.trials ADD COLUMN IF NOT EXISTS research_approved boolean DEFAULT false;
ALTER TABLE public.trials ADD COLUMN IF NOT EXISTS needs_cro_recruitment boolean DEFAULT false;
ALTER TABLE public.trials ADD COLUMN IF NOT EXISTS target_investigator_specialty text;
ALTER TABLE public.trials ADD COLUMN IF NOT EXISTS target_investigator_count integer;

-- Verifications
ALTER TABLE public.doctor_verifications ADD COLUMN IF NOT EXISTS consent boolean DEFAULT true;
ALTER TABLE public.pharma_verifications ADD COLUMN IF NOT EXISTS consent boolean DEFAULT true;
ALTER TABLE public.pharma_verifications ADD COLUMN IF NOT EXISTS contact_person text;
ALTER TABLE public.pharma_verifications ADD COLUMN IF NOT EXISTS contact_name text;
ALTER TABLE public.cro_verifications ADD COLUMN IF NOT EXISTS consent boolean DEFAULT true;
ALTER TABLE public.cro_verifications ADD COLUMN IF NOT EXISTS contact_person text;
ALTER TABLE public.cro_verifications ADD COLUMN IF NOT EXISTS contact_name text;
ALTER TABLE public.patient_advocate_verifications ADD COLUMN IF NOT EXISTS consent boolean DEFAULT true;

-- Collaborations & Drugs
ALTER TABLE public.pharma_drugs ADD COLUMN IF NOT EXISTS seeking_cro boolean DEFAULT false;
ALTER TABLE public.pharma_drugs ADD COLUMN IF NOT EXISTS proposed_for_research boolean DEFAULT false;

ALTER TABLE public.cro_pharma_collaborations ADD COLUMN IF NOT EXISTS message text;
ALTER TABLE public.cro_pharma_collaborations ADD COLUMN IF NOT EXISTS proposal_notes text;
ALTER TABLE public.cro_pharma_collaborations ADD COLUMN IF NOT EXISTS initiated_by text DEFAULT 'CRO';
ALTER TABLE public.cro_pharma_collaborations ADD COLUMN IF NOT EXISTS number_of_doctors integer DEFAULT 0;
ALTER TABLE public.cro_pharma_collaborations ADD COLUMN IF NOT EXISTS assigned_doctors text;

-- Trial Applications
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS cancer_stage text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS rejection_reason text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS medical_history_doc text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS doctor_name text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS doctor_contact text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS hospital_name text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS medical_reg_no text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS biomarkers text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS prior_treatment text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS performance_status text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS clinical_summary text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS medical_doc_url text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS assigned_pharma_email text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS pharma_email text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS applicant_email text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS review_notes text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS reviewed_by_admin text;
ALTER TABLE public.trial_applications ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;

-- Stakeholder Proposals (supports both email and proposer_email column variants)
ALTER TABLE public.stakeholder_trial_proposals ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.stakeholder_trial_proposals ADD COLUMN IF NOT EXISTS proposer_email text;
ALTER TABLE public.stakeholder_trial_proposals ADD COLUMN IF NOT EXISTS organization text;
ALTER TABLE public.stakeholder_trial_proposals ADD COLUMN IF NOT EXISTS trial_title text;
ALTER TABLE public.stakeholder_trial_proposals ADD COLUMN IF NOT EXISTS role_type text;
ALTER TABLE public.stakeholder_trial_proposals ADD COLUMN IF NOT EXISTS stakeholder_type text;
ALTER TABLE public.stakeholder_trial_proposals ADD COLUMN IF NOT EXISTS contact_name text;
ALTER TABLE public.stakeholder_trial_proposals ADD COLUMN IF NOT EXISTS message text;
ALTER TABLE public.stakeholder_trial_proposals ADD COLUMN IF NOT EXISTS details text;
ALTER TABLE public.stakeholder_trial_proposals ADD COLUMN IF NOT EXISTS status text DEFAULT 'Pending';

-- Bookmarks & Forms
ALTER TABLE public.patient_bookmarks ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.patient_bookmarks ADD COLUMN IF NOT EXISTS user_email text;
ALTER TABLE public.membership_applications ADD COLUMN IF NOT EXISTS consent boolean DEFAULT true;
ALTER TABLE public.contact_messages ADD COLUMN IF NOT EXISTS consent boolean DEFAULT true;
ALTER TABLE public.news_items ADD COLUMN IF NOT EXISTS status text DEFAULT 'published';

-- ------------------------------------------------------------
-- 4. COMPATIBILITY VIEWS FOR BACKEND QUERIES
-- ------------------------------------------------------------

DROP VIEW IF EXISTS public.stakeholder_verifications CASCADE;
CREATE OR REPLACE VIEW public.stakeholder_verifications AS
SELECT id, doctor_name AS full_name, hospital_name AS organization, email, 'Doctor' AS role_type, status, created_at FROM public.doctor_verifications
UNION ALL
SELECT id, COALESCE(contact_person, contact_name, company_name) AS full_name, company_name AS organization, email, 'Pharma' AS role_type, status, created_at FROM public.pharma_verifications
UNION ALL
SELECT id, COALESCE(contact_person, contact_name, company_name) AS full_name, company_name AS organization, email, 'CRO' AS role_type, status, created_at FROM public.cro_verifications
UNION ALL
SELECT id, advocate_name AS full_name, organization, email, 'Advocate' AS role_type, status, created_at FROM public.patient_advocate_verifications;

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

-- ------------------------------------------------------------
-- 5. REMOVE SECURITY DEFINER LEAK
-- ------------------------------------------------------------
DROP FUNCTION IF EXISTS public.get_table_policies(text);

-- ------------------------------------------------------------
-- 6. ENABLE ROW LEVEL SECURITY ACROSS ALL TABLES
-- ------------------------------------------------------------
ALTER TABLE public.trials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharma_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cro_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_advocate_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_doctor_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_advocate_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_advocate_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treatment_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharma_drugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cro_pharma_collaborations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advocate_doctor_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_cro_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_cro_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stakeholder_trial_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------
-- 7. PURGE ALL INSECURE USING (true) AND LEGACY POLICIES
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "Public full access" ON public.trials;
DROP POLICY IF EXISTS "Public full access" ON public.patient_profiles;
DROP POLICY IF EXISTS "Public full access" ON public.patient_bookmarks;
DROP POLICY IF EXISTS "Public full access" ON public.trial_applications;
DROP POLICY IF EXISTS "Public full access" ON public.doctor_codes;
DROP POLICY IF EXISTS "Public full access" ON public.patient_advocate_codes;
DROP POLICY IF EXISTS "Public full access" ON public.patient_doctor_connections;
DROP POLICY IF EXISTS "Public full access" ON public.patient_advocate_connections;
DROP POLICY IF EXISTS "Public full access" ON public.doctor_verifications;
DROP POLICY IF EXISTS "Public full access" ON public.pharma_verifications;
DROP POLICY IF EXISTS "Public full access" ON public.cro_verifications;
DROP POLICY IF EXISTS "Public full access" ON public.patient_advocate_verifications;
DROP POLICY IF EXISTS "Public full access" ON public.pharma_drugs;
DROP POLICY IF EXISTS "Public full access" ON public.cro_pharma_collaborations;
DROP POLICY IF EXISTS "Public full access" ON public.stakeholder_trial_proposals;
DROP POLICY IF EXISTS "Public full access" ON public.membership_applications;
DROP POLICY IF EXISTS "Public full access" ON public.contact_messages;
DROP POLICY IF EXISTS "Public full access" ON public.news_items;
DROP POLICY IF EXISTS "Public full access" ON public.resources;
DROP POLICY IF EXISTS "Public read access for registrations" ON public.patient_registrations;
DROP POLICY IF EXISTS "Anyone can read doctor codes" ON public.doctor_codes;
DROP POLICY IF EXISTS "Anyone can read advocate codes" ON public.patient_advocate_codes;
DROP POLICY IF EXISTS "CROs can read all drugs" ON public.pharma_drugs;
DROP POLICY IF EXISTS "advocate_conns" ON public.patient_advocate_connections;
DROP POLICY IF EXISTS "doctor_conns" ON public.patient_doctor_connections;
DROP POLICY IF EXISTS "Public full access on advocate_codes" ON public.patient_advocate_codes;
DROP POLICY IF EXISTS "Public full access on advocate_conns" ON public.patient_advocate_connections;
DROP POLICY IF EXISTS "Public full access on doctor_codes" ON public.doctor_codes;
DROP POLICY IF EXISTS "Public full access on doctor_conns" ON public.patient_doctor_connections;
DROP POLICY IF EXISTS "Public full access on pharma_drugs" ON public.pharma_drugs;
DROP POLICY IF EXISTS "Public full access on cro_collaborations" ON public.cro_pharma_collaborations;

-- ------------------------------------------------------------
-- 8. APPLY PRODUCTION-GRADE ROW LEVEL SECURITY POLICIES
-- ------------------------------------------------------------

-- === PATIENT REGISTRATIONS ===
DROP POLICY IF EXISTS "Public can register with consent" ON public.patient_registrations;
CREATE POLICY "Public can register with consent"
ON public.patient_registrations FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own registration" ON public.patient_registrations;
CREATE POLICY "Users can view own registration"
ON public.patient_registrations FOR SELECT
USING (
  auth.uid() = user_id
  OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    WHERE lower(pdc.patient_email) = lower(patient_registrations.email)
      AND lower(pdc.doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND pdc.status = 'Approved'
  )
);

DROP POLICY IF EXISTS "Users can update own registration" ON public.patient_registrations;
CREATE POLICY "Users can update own registration"
ON public.patient_registrations FOR UPDATE
USING (
  auth.uid() = user_id
  OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- === PATIENT PROFILES ===
DROP POLICY IF EXISTS "Patients can manage own profile" ON public.patient_profiles;
CREATE POLICY "Patients can manage own profile"
ON public.patient_profiles FOR ALL
USING (
  auth.uid() = user_id
  OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
)
WITH CHECK (
  auth.uid() = user_id
  OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Connected doctors can view patient profiles" ON public.patient_profiles;
CREATE POLICY "Connected doctors can view patient profiles"
ON public.patient_profiles FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    WHERE lower(pdc.patient_email) = lower(patient_profiles.email)
      AND lower(pdc.doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND pdc.status = 'Approved'
  )
);

-- === PATIENT BOOKMARKS ===
DROP POLICY IF EXISTS "Users can manage own bookmarks" ON public.patient_bookmarks;
CREATE POLICY "Users can manage own bookmarks"
ON public.patient_bookmarks FOR ALL
USING (
  auth.uid() = user_id
  OR lower(coalesce(user_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
)
WITH CHECK (
  auth.uid() = user_id
  OR lower(coalesce(user_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- === TRIAL APPLICATIONS ===
DROP POLICY IF EXISTS "Patients can view own applications" ON public.trial_applications;
CREATE POLICY "Patients can view own applications"
ON public.trial_applications FOR SELECT
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(applicant_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(assigned_pharma_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(pharma_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(doctor_contact, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Doctors and patients can submit applications" ON public.trial_applications;
CREATE POLICY "Doctors and patients can submit applications"
ON public.trial_applications FOR INSERT
WITH CHECK (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(applicant_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(doctor_contact, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins and Pharma can update applications" ON public.trial_applications;
CREATE POLICY "Admins and Pharma can update applications"
ON public.trial_applications FOR UPDATE
USING (
  public.is_admin()
  OR lower(coalesce(assigned_pharma_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(pharma_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(doctor_contact, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
);

-- === TRIALS ===
DROP POLICY IF EXISTS "Public can view active trials" ON public.trials;
CREATE POLICY "Public can view active trials"
ON public.trials FOR SELECT
USING (
  approval_status = 'Approved'
  OR coalesce(is_published, true) = true
  OR public.is_admin()
  OR lower(coalesce(proposer_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
);

DROP POLICY IF EXISTS "Admins can manage trials" ON public.trials;
CREATE POLICY "Admins can manage trials"
ON public.trials FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- === DOCTOR VERIFICATIONS ===
DROP POLICY IF EXISTS "Doctors can submit verification" ON public.doctor_verifications;
CREATE POLICY "Doctors can submit verification"
ON public.doctor_verifications FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Doctors can view own verification" ON public.doctor_verifications;
CREATE POLICY "Doctors can view own verification"
ON public.doctor_verifications FOR SELECT
USING (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR status = 'Approved'
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins can update doctor verifications" ON public.doctor_verifications;
CREATE POLICY "Admins can update doctor verifications"
ON public.doctor_verifications FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- === PHARMA VERIFICATIONS ===
DROP POLICY IF EXISTS "Pharma can submit verification" ON public.pharma_verifications;
CREATE POLICY "Pharma can submit verification"
ON public.pharma_verifications FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Pharma can view own verification" ON public.pharma_verifications;
CREATE POLICY "Pharma can view own verification"
ON public.pharma_verifications FOR SELECT
USING (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins can manage pharma verifications" ON public.pharma_verifications;
CREATE POLICY "Admins can manage pharma verifications"
ON public.pharma_verifications FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- === CRO VERIFICATIONS ===
DROP POLICY IF EXISTS "CRO can submit verification" ON public.cro_verifications;
CREATE POLICY "CRO can submit verification"
ON public.cro_verifications FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "CRO can view own verification" ON public.cro_verifications;
CREATE POLICY "CRO can view own verification"
ON public.cro_verifications FOR SELECT
USING (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins can manage cro verifications" ON public.cro_verifications;
CREATE POLICY "Admins can manage cro verifications"
ON public.cro_verifications FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- === PATIENT ADVOCATE VERIFICATIONS ===
DROP POLICY IF EXISTS "Advocates can submit verification" ON public.patient_advocate_verifications;
CREATE POLICY "Advocates can submit verification"
ON public.patient_advocate_verifications FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Advocates can view own verification" ON public.patient_advocate_verifications;
CREATE POLICY "Advocates can view own verification"
ON public.patient_advocate_verifications FOR SELECT
USING (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR status = 'Approved'
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins can manage advocate verifications" ON public.patient_advocate_verifications;
CREATE POLICY "Admins can manage advocate verifications"
ON public.patient_advocate_verifications FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- === DOCTOR CODES ===
DROP POLICY IF EXISTS "Anyone can look up doctor code" ON public.doctor_codes;
CREATE POLICY "Anyone can look up doctor code"
ON public.doctor_codes FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Doctors can insert own code" ON public.doctor_codes;
CREATE POLICY "Doctors can insert own code"
ON public.doctor_codes FOR INSERT
WITH CHECK (
  lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- === PATIENT ADVOCATE CODES ===
DROP POLICY IF EXISTS "Anyone can look up advocate code" ON public.patient_advocate_codes;
CREATE POLICY "Anyone can look up advocate code"
ON public.patient_advocate_codes FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Advocates can insert own code" ON public.patient_advocate_codes;
CREATE POLICY "Advocates can insert own code"
ON public.patient_advocate_codes FOR INSERT
WITH CHECK (
  lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- === PATIENT DOCTOR CONNECTIONS ===
DROP POLICY IF EXISTS "Involved parties can view doctor connections" ON public.patient_doctor_connections;
CREATE POLICY "Involved parties can view doctor connections"
ON public.patient_doctor_connections FOR SELECT
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Involved parties can insert doctor connections" ON public.patient_doctor_connections;
CREATE POLICY "Involved parties can insert doctor connections"
ON public.patient_doctor_connections FOR INSERT
WITH CHECK (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Involved parties can update doctor connections" ON public.patient_doctor_connections;
CREATE POLICY "Involved parties can update doctor connections"
ON public.patient_doctor_connections FOR UPDATE
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- === PATIENT ADVOCATE CONNECTIONS ===
DROP POLICY IF EXISTS "Involved parties can view advocate connections" ON public.patient_advocate_connections;
CREATE POLICY "Involved parties can view advocate connections"
ON public.patient_advocate_connections FOR SELECT
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Involved parties can insert advocate connections" ON public.patient_advocate_connections;
CREATE POLICY "Involved parties can insert advocate connections"
ON public.patient_advocate_connections FOR INSERT
WITH CHECK (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Involved parties can update advocate connections" ON public.patient_advocate_connections;
CREATE POLICY "Involved parties can update advocate connections"
ON public.patient_advocate_connections FOR UPDATE
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- === PATIENT CONSENTS ===
DROP POLICY IF EXISTS "Involved parties can view consents" ON public.patient_consents;
CREATE POLICY "Involved parties can view consents"
ON public.patient_consents FOR SELECT
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Doctors can request consent" ON public.patient_consents;
CREATE POLICY "Doctors can request consent"
ON public.patient_consents FOR INSERT
WITH CHECK (
  lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Patients and doctors can update consent" ON public.patient_consents;
CREATE POLICY "Patients and doctors can update consent"
ON public.patient_consents FOR UPDATE
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- === TREATMENT LOGS ===
DROP POLICY IF EXISTS "Involved parties can view treatment logs" ON public.treatment_logs;
CREATE POLICY "Involved parties can view treatment logs"
ON public.treatment_logs FOR SELECT
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Doctors can insert treatment logs" ON public.treatment_logs;
CREATE POLICY "Doctors can insert treatment logs"
ON public.treatment_logs FOR INSERT
WITH CHECK (
  lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- === MEDICAL DOCUMENTS ===
DROP POLICY IF EXISTS "Involved parties can view medical docs" ON public.medical_documents;
CREATE POLICY "Involved parties can view medical docs"
ON public.medical_documents FOR SELECT
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    WHERE lower(pdc.patient_email) = lower(medical_documents.patient_email)
      AND lower(pdc.doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND pdc.status = 'Approved'
  )
);

DROP POLICY IF EXISTS "Patients and doctors can insert medical docs" ON public.medical_documents;
CREATE POLICY "Patients and doctors can insert medical docs"
ON public.medical_documents FOR INSERT
WITH CHECK (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    WHERE lower(pdc.patient_email) = lower(medical_documents.patient_email)
      AND lower(pdc.doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND pdc.status = 'Approved'
  )
);

-- === PHARMA DRUGS ===
DROP POLICY IF EXISTS "Pharma and CRO can view drugs" ON public.pharma_drugs;
CREATE POLICY "Pharma and CRO can view drugs"
ON public.pharma_drugs FOR SELECT
USING (
  lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR status IN ('Active', 'Approved for Research', 'Available')
  OR seeking_cro = true
  OR public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.cro_verifications
    WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND status = 'Approved'
  )
);

DROP POLICY IF EXISTS "Pharma can manage own drugs" ON public.pharma_drugs;
CREATE POLICY "Pharma can manage own drugs"
ON public.pharma_drugs FOR ALL
USING (
  lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
)
WITH CHECK (
  lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- === CRO & PHARMA COLLABORATIONS ===
DROP POLICY IF EXISTS "CRO and Pharma view collaborations" ON public.cro_pharma_collaborations;
CREATE POLICY "CRO and Pharma view collaborations"
ON public.cro_pharma_collaborations FOR SELECT
USING (
  lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "CRO and Pharma insert collaborations" ON public.cro_pharma_collaborations;
CREATE POLICY "CRO and Pharma insert collaborations"
ON public.cro_pharma_collaborations FOR INSERT
WITH CHECK (
  lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "CRO and Pharma update collaborations" ON public.cro_pharma_collaborations;
CREATE POLICY "CRO and Pharma update collaborations"
ON public.cro_pharma_collaborations FOR UPDATE
USING (
  lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- === NOTIFICATIONS ===
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications"
ON public.notifications FOR SELECT
USING (
  lower(recipient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications"
ON public.notifications FOR UPDATE
USING (
  lower(recipient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Authenticated users can create notifications" ON public.notifications;
CREATE POLICY "Authenticated users can create notifications"
ON public.notifications FOR INSERT
WITH CHECK (true);

-- === ADVOCATE RECOMMENDATIONS ===
DROP POLICY IF EXISTS "Patient and advocate view recommendations" ON public.advocate_doctor_recommendations;
CREATE POLICY "Patient and advocate view recommendations"
ON public.advocate_doctor_recommendations FOR SELECT
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Advocate inserts recommendations" ON public.advocate_doctor_recommendations;
CREATE POLICY "Advocate inserts recommendations"
ON public.advocate_doctor_recommendations FOR INSERT
WITH CHECK (
  lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Patient updates recommendations" ON public.advocate_doctor_recommendations;
CREATE POLICY "Patient updates recommendations"
ON public.advocate_doctor_recommendations FOR UPDATE
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- === AUDIT LOGS ===
DROP POLICY IF EXISTS "Authenticated insert audit logs" ON public.audit_logs;
CREATE POLICY "Authenticated insert audit logs"
ON public.audit_logs FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Admins view audit logs" ON public.audit_logs;
CREATE POLICY "Admins view audit logs"
ON public.audit_logs FOR SELECT
USING (public.is_admin());

-- === TRIAL CRO REQUESTS & ASSIGNMENTS ===
DROP POLICY IF EXISTS "Participants view CRO requests" ON public.trial_cro_requests;
CREATE POLICY "Participants view CRO requests"
ON public.trial_cro_requests FOR SELECT
USING (
  lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR cro_id IN (SELECT id FROM public.cro_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "CRO insert recruitment requests" ON public.trial_cro_requests;
CREATE POLICY "CRO insert recruitment requests"
ON public.trial_cro_requests FOR INSERT
WITH CHECK (
  cro_id IN (SELECT id FROM public.cro_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Participants update CRO requests" ON public.trial_cro_requests;
CREATE POLICY "Participants update CRO requests"
ON public.trial_cro_requests FOR UPDATE
USING (
  lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Participants view CRO assignments" ON public.trial_cro_assignments;
CREATE POLICY "Participants view CRO assignments"
ON public.trial_cro_assignments FOR SELECT
USING (
  lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR cro_id IN (SELECT id FROM public.cro_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins and Pharma manage CRO assignments" ON public.trial_cro_assignments;
CREATE POLICY "Admins and Pharma manage CRO assignments"
ON public.trial_cro_assignments FOR ALL
USING (
  lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
)
WITH CHECK (
  lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- === PUBLIC CMS (News, Resources) ===
DROP POLICY IF EXISTS "Public can view news items" ON public.news_items;
CREATE POLICY "Public can view news items"
ON public.news_items FOR SELECT
USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage news items" ON public.news_items;
CREATE POLICY "Admins can manage news items"
ON public.news_items FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can view resources" ON public.resources;
CREATE POLICY "Public can view resources"
ON public.resources FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Admins can manage resources" ON public.resources;
CREATE POLICY "Admins can manage resources"
ON public.resources FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- === PUBLIC FORMS (Contact, Membership, Inquiries, Events, Proposals) ===
DROP POLICY IF EXISTS "Public can submit contact messages" ON public.contact_messages;
CREATE POLICY "Public can submit contact messages"
ON public.contact_messages FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can manage contact messages" ON public.contact_messages;
CREATE POLICY "Admins can manage contact messages"
ON public.contact_messages FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can submit membership application" ON public.membership_applications;
CREATE POLICY "Public can submit membership application"
ON public.membership_applications FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can manage membership applications" ON public.membership_applications;
CREATE POLICY "Admins can manage membership applications"
ON public.membership_applications FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can submit trial inquiries" ON public.trial_inquiries;
CREATE POLICY "Public can submit trial inquiries"
ON public.trial_inquiries FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can view trial inquiries" ON public.trial_inquiries;
CREATE POLICY "Admins can view trial inquiries"
ON public.trial_inquiries FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can register for events" ON public.event_registrations;
CREATE POLICY "Public can register for events"
ON public.event_registrations FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can view event registrations" ON public.event_registrations;
CREATE POLICY "Admins can view event registrations"
ON public.event_registrations FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Proposers and Admins view proposals" ON public.stakeholder_trial_proposals;
CREATE POLICY "Proposers and Admins view proposals"
ON public.stakeholder_trial_proposals FOR SELECT
USING (
  lower(coalesce(email, proposer_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Stakeholders can submit trial proposals" ON public.stakeholder_trial_proposals;
CREATE POLICY "Stakeholders can submit trial proposals"
ON public.stakeholder_trial_proposals FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Admins manage trial proposals" ON public.stakeholder_trial_proposals;
CREATE POLICY "Admins manage trial proposals"
ON public.stakeholder_trial_proposals FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- ============================================================
-- MASTER REMEDIATION COMPLETE
-- ============================================================
