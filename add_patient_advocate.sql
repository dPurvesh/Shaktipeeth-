-- ============================================================
-- Patient Advocate Feature - Database Migration
-- Run this in Supabase Dashboard → SQL Editor
-- Mirrors the patterns of doctor_codes, doctor_verifications,
-- patient_doctor_connections exactly.
-- ============================================================

-- 1. PATIENT ADVOCATE VERIFICATIONS (mirrors doctor_verifications)
CREATE TABLE IF NOT EXISTS public.patient_advocate_verifications (
  id uuid primary key default gen_random_uuid(),
  advocate_name text not null,
  organization text not null,
  email text not null,
  phone text not null,
  city text not null,
  state text not null,
  specialization text not null,         -- e.g. "Rare Diseases", "Oncology"
  certification_id text not null,        -- e.g. credential / certification number
  org_affiliation text,                  -- optional: affiliated hospital or NGO
  verification_link text,
  verification_document text,
  message text,
  consent boolean not null default false,
  status text not null default 'Pending verification',
  rejection_reason text,
  created_at timestamptz not null default now()
);

ALTER TABLE public.patient_advocate_verifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can insert advocate verifications" ON public.patient_advocate_verifications;
CREATE POLICY "Anyone can insert advocate verifications"
  ON public.patient_advocate_verifications FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can manage advocate verifications" ON public.patient_advocate_verifications;
CREATE POLICY "Admins can manage advocate verifications"
  ON public.patient_advocate_verifications FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Advocates can read their own verification" ON public.patient_advocate_verifications;
CREATE POLICY "Advocates can read their own verification"
  ON public.patient_advocate_verifications FOR SELECT
  USING (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

CREATE INDEX IF NOT EXISTS patient_advocate_verifications_email_idx
  ON public.patient_advocate_verifications(email);

-- ============================================================
-- 2. PATIENT ADVOCATE CODES (mirrors doctor_codes exactly)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.patient_advocate_codes (
  advocate_code text primary key,
  advocate_email text not null unique,
  created_at timestamptz not null default now()
);

ALTER TABLE public.patient_advocate_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read advocate codes" ON public.patient_advocate_codes;
CREATE POLICY "Anyone can read advocate codes"
  ON public.patient_advocate_codes FOR SELECT USING (true);

DROP POLICY IF EXISTS "Advocates can manage their own codes" ON public.patient_advocate_codes;
CREATE POLICY "Advocates can manage their own codes"
  ON public.patient_advocate_codes FOR ALL
  USING (lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
  WITH CHECK (lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- ============================================================
-- 3. PATIENT ADVOCATE CONNECTIONS (mirrors patient_doctor_connections)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.patient_advocate_connections (
  id uuid primary key default gen_random_uuid(),
  patient_email text not null,
  advocate_email text not null,
  status text not null default 'Pending',   -- Pending | Approved | Rejected
  consent_expires_at timestamptz,
  created_at timestamptz not null default now()
);

ALTER TABLE public.patient_advocate_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can insert advocate connections" ON public.patient_advocate_connections;
CREATE POLICY "Anyone can insert advocate connections"
  ON public.patient_advocate_connections FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Patients can read their own advocate connections" ON public.patient_advocate_connections;
CREATE POLICY "Patients can read their own advocate connections"
  ON public.patient_advocate_connections FOR SELECT
  USING (lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

DROP POLICY IF EXISTS "Advocates can read and update their connections" ON public.patient_advocate_connections;
CREATE POLICY "Advocates can read and update their connections"
  ON public.patient_advocate_connections FOR ALL
  USING (lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
  WITH CHECK (lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

CREATE INDEX IF NOT EXISTS patient_advocate_connections_patient_idx
  ON public.patient_advocate_connections(patient_email);
CREATE INDEX IF NOT EXISTS patient_advocate_connections_advocate_idx
  ON public.patient_advocate_connections(advocate_email);

-- ============================================================
-- 4. ALTER patient_profiles (add advocate fields)
-- ============================================================
ALTER TABLE public.patient_profiles
  ADD COLUMN IF NOT EXISTS advocate_assisted boolean not null default false,
  ADD COLUMN IF NOT EXISTS advocate_connection_id uuid
    references public.patient_advocate_connections(id) on delete set null;
