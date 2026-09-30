-- ============================================================
-- Migration 1: Core Schema & Extensions
-- ============================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;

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

-- Core trials catalog
CREATE TABLE IF NOT EXISTS public.trials (
  id text PRIMARY KEY,
  title text NOT NULL,
  area text NOT NULL,
  phase text NOT NULL CHECK (phase IN ('Phase I', 'Phase II', 'Phase III', 'Phase IV')),
  location text NOT NULL,
  state text NOT NULL,
  status text NOT NULL CHECK (status IN ('Recruiting', 'Active', 'Completed')),
  sponsor_type text NOT NULL CHECK (sponsor_type IN ('Academic', 'Pharma/Biotech', 'Government', 'CRO')),
  sponsor text NOT NULL,
  principal_investigator text NOT NULL,
  description text NOT NULL,
  full_description text NOT NULL,
  eligibility text NOT NULL,
  inclusion text[] NOT NULL DEFAULT '{}',
  exclusion text[] NOT NULL DEFAULT '{}',
  sites text[] NOT NULL DEFAULT '{}',
  created_at timestamptz DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz DEFAULT timezone('utc'::text, now()),
  proposer_email text,
  approval_status text DEFAULT 'Approved',
  is_published boolean DEFAULT true,
  drug_name text,
  research_approved boolean DEFAULT false
);

-- Core patient registrations & identities
CREATE TABLE IF NOT EXISTS public.patient_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  age int,
  gender text,
  diagnosis text,
  location text,
  contact text,
  email text NOT NULL,
  consent boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT timezone('utc'::text, now()),
  blood_group text,
  date_of_birth text,
  city text,
  state text,
  treating_doctor_email text
);

-- Clinical patient profiles
CREATE TABLE IF NOT EXISTS public.patient_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL,
  blood_group text,
  allergies text,
  current_medications text,
  emergency_contact_name text,
  emergency_contact_phone text,
  emergency_contact_relation text,
  diagnosis text,
  cancer_stage text,
  document_path text,
  extracted_info text,
  date_of_birth date,
  gender text,
  contact_number text,
  city text,
  state text,
  created_at timestamptz DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz DEFAULT timezone('utc'::text, now())
);

-- Trial applications
CREATE TABLE IF NOT EXISTS public.trial_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  trial_id text REFERENCES public.trials(id) ON DELETE CASCADE,
  trial_title text NOT NULL,
  patient_email text NOT NULL,
  status text NOT NULL DEFAULT 'Pending Admin Approval',
  consent_note text,
  created_at timestamptz DEFAULT timezone('utc'::text, now()),
  applicant_type text,
  applicant_email text,
  pharma_email text,
  cancer_type text,
  cancer_stage text,
  biomarkers text,
  prior_treatment text,
  performance_status text,
  clinical_summary text,
  medical_doc_url text,
  medical_history_doc text,
  rejection_reason text,
  doctor_name text,
  doctor_contact text,
  hospital_name text,
  medical_reg_no text,
  assigned_pharma_email text,
  review_notes text,
  reviewed_by_admin text,
  reviewed_at timestamptz
);
