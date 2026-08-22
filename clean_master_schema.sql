-- ============================================================
-- SHAKTIPEETH CLINICAL TRIAL CONSORTIUM - MASTER SCHEMA
-- Clean, Minimal, and Production-Ready Supabase SQL Setup
-- ============================================================

-- 1. DROP UNUSED LEGACY TABLES (Clean up database noise)
DROP TABLE IF EXISTS public.treatment_logs CASCADE;
DROP TABLE IF EXISTS public.medical_documents CASCADE;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.trial_enrollment_requests CASCADE;
DROP TABLE IF EXISTS public.pi_applications CASCADE;
DROP TABLE IF EXISTS public.event_registrations CASCADE;
DROP TABLE IF EXISTS public.trial_inquiries CASCADE;
DROP TABLE IF EXISTS public.patient_consents CASCADE;

-- ============================================================
-- 2. CORE CLINICAL TRIALS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.trials (
  id text PRIMARY KEY,
  title text NOT NULL,
  area text NOT NULL,
  phase text NOT NULL,
  location text NOT NULL,
  state text NOT NULL,
  status text NOT NULL DEFAULT 'Recruiting',
  description text,
  eligibility_criteria text,
  principal_investigator text,
  sponsor text,
  sponsor_type text DEFAULT 'Academic',
  contact_email text,
  duration text,
  approval_status text NOT NULL DEFAULT 'Approved',
  proposer_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 3. PATIENT PROFILES & BOOKMARKS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.patient_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE,
  full_name text NOT NULL,
  date_of_birth text,
  gender text,
  contact_number text,
  email text UNIQUE NOT NULL,
  state text,
  city text,
  emergency_contact_name text,
  emergency_contact_phone text,
  emergency_contact_relation text,
  blood_group text,
  allergies text,
  current_medications text,
  diagnosis text,
  document_path text,
  extracted_info text,
  advocate_assisted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, trial_id)
);

-- ============================================================
-- 4. TRIAL APPLICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.trial_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id text REFERENCES public.trials(id) ON DELETE SET NULL,
  trial_title text NOT NULL,
  patient_name text NOT NULL,
  patient_email text NOT NULL,
  patient_phone text,
  doctor_name text,
  doctor_contact text,
  summary text,
  applicant_type text NOT NULL DEFAULT 'Doctor',
  applicant_email text,
  pharma_email text,
  age text,
  gender text,
  cancer_type text,
  cancer_stage text,
  biomarkers text,
  prior_treatments text,
  performance_status text,
  rejection_reason text,
  status text NOT NULL DEFAULT 'Submitted',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 5. REFERRAL / INVITE CODES (DOCTOR & ADVOCATE)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.doctor_codes (
  doctor_code text PRIMARY KEY,
  doctor_email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_advocate_codes (
  advocate_code text PRIMARY KEY,
  advocate_email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 6. PATIENT CONNECTIONS (DOCTOR & ADVOCATE)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.patient_doctor_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_email text NOT NULL,
  doctor_email text NOT NULL,
  status text NOT NULL DEFAULT 'Pending',   -- Pending | Approved | Rejected
  consent_expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_advocate_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_email text NOT NULL,
  advocate_email text NOT NULL,
  status text NOT NULL DEFAULT 'Pending',   -- Pending | Approved | Rejected
  consent_expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 7. STAKEHOLDER VERIFICATIONS (DOCTOR, ADVOCATE, PHARMA, CRO)
-- ============================================================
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
  status text NOT NULL DEFAULT 'Pending',
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pharma_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  company_name text NOT NULL,
  contact_person text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  cin_or_gln text NOT NULL,
  verification_type text DEFAULT 'link',
  verification_link text,
  verification_document text,
  status text NOT NULL DEFAULT 'Pending',
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cro_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  company_name text NOT NULL,
  contact_person text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  registration_id text NOT NULL,
  verification_type text DEFAULT 'link',
  verification_link text,
  verification_document text,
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
  status text NOT NULL DEFAULT 'Pending',
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 8. PHARMA DRUGS & CRO COLLABORATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.pharma_drugs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pharma_email text NOT NULL,
  drug_name text NOT NULL,
  therapeutic_area text NOT NULL,
  target_indication text,
  mechanism_of_action text,
  description text,
  phase text NOT NULL,
  target_enrollment integer DEFAULT 50,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cro_pharma_collaborations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  drug_id uuid REFERENCES public.pharma_drugs(id) ON DELETE CASCADE,
  cro_email text NOT NULL,
  proposed_budget text,
  proposal_notes text,
  status text NOT NULL DEFAULT 'Proposed', -- Proposed | Accepted | Rejected
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stakeholder_trial_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization text NOT NULL,
  trial_title text NOT NULL,
  email text NOT NULL,
  phone text,
  role_type text NOT NULL,
  details text NOT NULL,
  status text NOT NULL DEFAULT 'Under Review',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 9. FORM SUBMISSIONS & MEMBERSHIP APPLICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.membership_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  organization text NOT NULL,
  membership_type text NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'Under Review',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 10. CMS CONTENT (NEWS & RESOURCES)
-- ============================================================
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

-- ============================================================
-- 11. ROW LEVEL SECURITY (RLS) - OPEN POLICIES FOR DEMO & WEB APP
-- ============================================================
ALTER TABLE public.trials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_advocate_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_doctor_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_advocate_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharma_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cro_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_advocate_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharma_drugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cro_pharma_collaborations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stakeholder_trial_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;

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

CREATE POLICY "Public full access" ON public.trials FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.patient_profiles FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.patient_bookmarks FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.trial_applications FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.doctor_codes FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.patient_advocate_codes FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.patient_doctor_connections FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.patient_advocate_connections FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.doctor_verifications FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.pharma_verifications FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.cro_verifications FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.patient_advocate_verifications FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.pharma_drugs FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.cro_pharma_collaborations FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.stakeholder_trial_proposals FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.membership_applications FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.contact_messages FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.news_items FOR ALL USING (true);
CREATE POLICY "Public full access" ON public.resources FOR ALL USING (true);

-- ============================================================
-- 12. PERFORMANCE INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS trials_area_idx ON public.trials(area);
CREATE INDEX IF NOT EXISTS trials_status_idx ON public.trials(status);
CREATE INDEX IF NOT EXISTS patient_doctor_connections_patient_idx ON public.patient_doctor_connections(patient_email);
CREATE INDEX IF NOT EXISTS patient_doctor_connections_doctor_idx ON public.patient_doctor_connections(doctor_email);
CREATE INDEX IF NOT EXISTS patient_advocate_connections_patient_idx ON public.patient_advocate_connections(patient_email);
CREATE INDEX IF NOT EXISTS patient_advocate_connections_advocate_idx ON public.patient_advocate_connections(advocate_email);
