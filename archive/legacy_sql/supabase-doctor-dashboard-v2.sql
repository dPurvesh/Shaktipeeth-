-- Database Schema Additions for Doctor Dashboard V2 & Patient Connection Workflow

-- 1. Create Patient-Doctor Connections
CREATE TABLE IF NOT EXISTS public.patient_doctor_connections (
  id uuid primary key default gen_random_uuid(),
  patient_email text not null,
  doctor_email text not null,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected', 'Expired')),
  consent_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (patient_email, doctor_email)
);

ALTER TABLE public.patient_doctor_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Doctors can view and manage their connections" ON public.patient_doctor_connections;
CREATE POLICY "Doctors can view and manage their connections"
ON public.patient_doctor_connections FOR ALL
USING (lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
WITH CHECK (lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

DROP POLICY IF EXISTS "Patients can view and create connections" ON public.patient_doctor_connections;
CREATE POLICY "Patients can view and create connections"
ON public.patient_doctor_connections FOR ALL
USING (lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
WITH CHECK (lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- 2. Modify patient_profiles
ALTER TABLE public.patient_profiles
ADD COLUMN IF NOT EXISTS cancer_stage text,
ADD COLUMN IF NOT EXISTS date_diagnosed date,
ADD COLUMN IF NOT EXISTS histopathology_report text,
ADD COLUMN IF NOT EXISTS biomarker_details text,
ADD COLUMN IF NOT EXISTS previous_treatments text;

-- 3. Medical Documents
CREATE TABLE IF NOT EXISTS public.medical_documents (
  id uuid primary key default gen_random_uuid(),
  patient_email text not null,
  document_type text not null,
  document_url text not null,
  uploaded_at timestamptz not null default now()
);

ALTER TABLE public.medical_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Patients can manage their documents" ON public.medical_documents;
CREATE POLICY "Patients can manage their documents"
ON public.medical_documents FOR ALL
USING (lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
WITH CHECK (lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

DROP POLICY IF EXISTS "Doctors can view connected patient documents" ON public.medical_documents;
CREATE POLICY "Doctors can view connected patient documents"
ON public.medical_documents FOR SELECT
USING (
  exists (
    select 1 from public.patient_doctor_connections pdc
    where lower(pdc.patient_email) = lower(medical_documents.patient_email)
    and lower(pdc.doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    and pdc.status = 'Approved'
    and (pdc.consent_expires_at is null or pdc.consent_expires_at > now())
  )
);

-- 4. Trial Enrollment Requests
CREATE TABLE IF NOT EXISTS public.trial_enrollment_requests (
  id uuid primary key default gen_random_uuid(),
  patient_email text not null,
  doctor_email text not null,
  trial_id text not null references public.trials(id) on delete cascade,
  status text not null default 'Pending Review' check (status in ('Pending Review', 'Approved', 'Enrolled', 'Active Treatment', 'Completed')),
  diagnosis_summary text,
  supporting_documents text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

ALTER TABLE public.trial_enrollment_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Doctors can manage their enrollment requests" ON public.trial_enrollment_requests;
CREATE POLICY "Doctors can manage their enrollment requests"
ON public.trial_enrollment_requests FOR ALL
USING (lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
WITH CHECK (lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

DROP POLICY IF EXISTS "Patients can view their enrollment requests" ON public.trial_enrollment_requests;
CREATE POLICY "Patients can view their enrollment requests"
ON public.trial_enrollment_requests FOR SELECT
USING (lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- 5. Modify treatment_logs
ALTER TABLE public.treatment_logs
ADD COLUMN IF NOT EXISTS visit_date date,
ADD COLUMN IF NOT EXISTS treatment_administered text,
ADD COLUMN IF NOT EXISTS medication_given text,
ADD COLUMN IF NOT EXISTS clinical_observation text,
ADD COLUMN IF NOT EXISTS severity_level text check (severity_level in ('Mild', 'Moderate', 'Severe', 'None', '')),
ADD COLUMN IF NOT EXISTS tumor_response text,
ADD COLUMN IF NOT EXISTS lab_results text,
ADD COLUMN IF NOT EXISTS notes text;

-- 6. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_email text not null,
  role text not null,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view and manage their own notifications" ON public.notifications;
CREATE POLICY "Users can view and manage their own notifications"
ON public.notifications FOR ALL
USING (lower(recipient_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
WITH CHECK (lower(recipient_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
