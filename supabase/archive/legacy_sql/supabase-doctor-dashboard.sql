-- Database Schema Additions for Doctor Dashboard

-- 1. Add treating_doctor_email to patient_registrations
ALTER TABLE public.patient_registrations 
ADD COLUMN IF NOT EXISTS treating_doctor_email text;

CREATE INDEX IF NOT EXISTS patient_registrations_treating_doctor_idx 
ON public.patient_registrations(treating_doctor_email);

-- Update RLS for patient_registrations to allow doctors to view their patients
DROP POLICY IF EXISTS "Doctors can read their patients" ON public.patient_registrations;
CREATE POLICY "Doctors can read their patients"
ON public.patient_registrations FOR SELECT
USING (lower(treating_doctor_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- 2. Create treatment_logs table
CREATE TABLE IF NOT EXISTS public.treatment_logs (
  id uuid primary key default gen_random_uuid(),
  patient_email text not null,
  trial_id text not null references public.trials(id) on delete cascade,
  doctor_email text not null,
  side_effects text,
  results text not null,
  created_at timestamptz not null default now()
);

ALTER TABLE public.treatment_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for treatment_logs
DROP POLICY IF EXISTS "Doctors can manage their treatment logs" ON public.treatment_logs;
CREATE POLICY "Doctors can manage their treatment logs"
ON public.treatment_logs FOR ALL
USING (lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
WITH CHECK (lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

DROP POLICY IF EXISTS "Patients can view their treatment logs" ON public.treatment_logs;
CREATE POLICY "Patients can view their treatment logs"
ON public.treatment_logs FOR SELECT
USING (lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

DROP POLICY IF EXISTS "Admins can manage treatment logs" ON public.treatment_logs;
CREATE POLICY "Admins can manage treatment logs"
ON public.treatment_logs FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE INDEX IF NOT EXISTS treatment_logs_patient_idx ON public.treatment_logs(patient_email);
CREATE INDEX IF NOT EXISTS treatment_logs_trial_idx ON public.treatment_logs(trial_id);
CREATE INDEX IF NOT EXISTS treatment_logs_doctor_idx ON public.treatment_logs(doctor_email);
