-- ============================================================
-- MIGRATION: advocate_doctor_recommendations
-- PA recommends a doctor to a patient (in-app message)
-- Run this in your Supabase SQL editor
-- ============================================================

CREATE TABLE IF NOT EXISTS public.advocate_doctor_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  advocate_email text NOT NULL,
  patient_email text NOT NULL,
  doctor_code text NOT NULL,
  doctor_name text,
  message text,
  status text NOT NULL DEFAULT 'sent', -- 'sent' | 'used' | 'dismissed'
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.advocate_doctor_recommendations ENABLE ROW LEVEL SECURITY;

-- Patient can read their own recommendations
DROP POLICY IF EXISTS "Patient reads own recommendations" ON public.advocate_doctor_recommendations;
CREATE POLICY "Patient reads own recommendations" ON public.advocate_doctor_recommendations
  FOR SELECT USING (lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- Patient can update status (to mark used/dismissed)
DROP POLICY IF EXISTS "Patient updates own recommendations" ON public.advocate_doctor_recommendations;
CREATE POLICY "Patient updates own recommendations" ON public.advocate_doctor_recommendations
  FOR UPDATE USING (lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- Advocate can insert and read their own recommendations
DROP POLICY IF EXISTS "Advocate manages their recommendations" ON public.advocate_doctor_recommendations;
CREATE POLICY "Advocate manages their recommendations" ON public.advocate_doctor_recommendations
  FOR ALL USING (lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
  WITH CHECK (lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
