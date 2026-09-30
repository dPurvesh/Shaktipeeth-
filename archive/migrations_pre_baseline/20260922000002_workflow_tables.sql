-- ============================================================
-- Migration 2: Stakeholder & Clinical Workflow Tables
-- ============================================================

-- Stakeholder Verifications
CREATE TABLE IF NOT EXISTS public.doctor_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_name text NOT NULL,
  hospital_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  specialization text,
  nmr_number text NOT NULL,
  verification_link text,
  verification_document text,
  message text,
  consent boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'Pending Review',
  rejection_reason text,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.pharma_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_name text NOT NULL,
  company_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  specialization text,
  manufacturing_license text NOT NULL,
  verification_link text,
  verification_document text,
  message text,
  consent boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'Pending Review',
  rejection_reason text,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.cro_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_name text NOT NULL,
  company_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  specialization text,
  cro_registration_id text NOT NULL,
  verification_link text,
  verification_document text,
  message text,
  consent boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'Pending Review',
  rejection_reason text,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.patient_advocate_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  advocate_name text NOT NULL,
  organization text,
  email text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  specialization text,
  certification_id text,
  org_affiliation text,
  verification_link text,
  verification_document text,
  message text,
  consent boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'Pending Review',
  rejection_reason text,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

-- Doctor & Advocate Codes
CREATE TABLE IF NOT EXISTS public.doctor_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_email text NOT NULL,
  doctor_code text NOT NULL UNIQUE,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.patient_advocate_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  advocate_email text NOT NULL,
  advocate_code text NOT NULL UNIQUE,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

-- Doctor & Advocate Connections
CREATE TABLE IF NOT EXISTS public.patient_doctor_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_email text NOT NULL,
  doctor_email text NOT NULL,
  connection_code text,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Disconnected')),
  consent_expires_at timestamptz,
  created_at timestamptz DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.patient_advocate_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_email text NOT NULL,
  advocate_email text NOT NULL,
  connection_code text,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Disconnected')),
  consent_expires_at timestamptz,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

-- Consents & Active Treatments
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

-- Pharma Drugs & CRO Collaborations
CREATE TABLE IF NOT EXISTS public.pharma_drugs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pharma_email text NOT NULL,
  company_name text NOT NULL,
  drug_name text NOT NULL,
  therapeutic_area text NOT NULL,
  target_indication text,
  mechanism_of_action text,
  phase text NOT NULL,
  description text,
  seeking_cro boolean DEFAULT false,
  proposed_for_research boolean DEFAULT false,
  status text NOT NULL DEFAULT 'Available',
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.cro_pharma_collaborations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  drug_id uuid NOT NULL REFERENCES public.pharma_drugs(id) ON DELETE CASCADE,
  pharma_email text NOT NULL,
  cro_email text NOT NULL,
  proposal_notes text,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Declined', 'Completed')),
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

-- Public Forms & CMS
CREATE TABLE IF NOT EXISTS public.patient_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  trial_id text REFERENCES public.trials(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT timezone('utc'::text, now()),
  UNIQUE(user_id, trial_id)
);

CREATE TABLE IF NOT EXISTS public.stakeholder_trial_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization text NOT NULL,
  contact_name text NOT NULL,
  email text NOT NULL,
  stakeholder_type text NOT NULL,
  trial_title text NOT NULL,
  therapeutic_area text,
  city text,
  recruitment_goal int,
  message text,
  consent boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'Pending review',
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.membership_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  organization text NOT NULL,
  membership_type text NOT NULL,
  email text NOT NULL,
  message text,
  consent boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'Pending review',
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  organization text,
  query_type text,
  message text NOT NULL,
  consent boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.news_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL,
  date text NOT NULL,
  read_time text NOT NULL,
  summary text NOT NULL,
  content text NOT NULL,
  published boolean DEFAULT true,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL,
  format text NOT NULL,
  pages text NOT NULL,
  summary text NOT NULL,
  download_url text NOT NULL,
  created_at timestamptz DEFAULT timezone('utc'::text, now())
);
