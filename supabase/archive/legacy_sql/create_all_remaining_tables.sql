-- ============================================================
-- Shaktipeeth Consortium - Comprehensive Live Database Schema
-- Run this script in your Supabase SQL Editor to create all missing tables
-- ============================================================

-- 1. Patient Advocate Codes & Connections
CREATE TABLE IF NOT EXISTS public.patient_advocate_codes (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    advocate_email text UNIQUE NOT NULL,
    advocate_code text UNIQUE NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_advocate_connections (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_email text NOT NULL,
    advocate_email text NOT NULL,
    status text DEFAULT 'Pending',
    consent_expires_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now()
);

-- 2. Doctor / Investigator Codes & Connections
CREATE TABLE IF NOT EXISTS public.doctor_codes (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    doctor_email text UNIQUE NOT NULL,
    doctor_code text UNIQUE NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_doctor_connections (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_email text NOT NULL,
    doctor_email text NOT NULL,
    status text DEFAULT 'Pending',
    created_at timestamp with time zone DEFAULT now()
);

-- 3. Pharma Drugs Portfolio
CREATE TABLE IF NOT EXISTS public.pharma_drugs (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    pharma_email text NOT NULL,
    company_name text NOT NULL,
    drug_name text NOT NULL,
    therapeutic_area text NOT NULL,
    phase text NOT NULL,
    description text NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

-- 4. CRO & Pharma Collaborations
CREATE TABLE IF NOT EXISTS public.cro_pharma_collaborations (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    cro_email text NOT NULL,
    pharma_email text NOT NULL,
    drug_id uuid REFERENCES public.pharma_drugs(id) ON DELETE CASCADE,
    initiated_by text NOT NULL,
    message text,
    status text DEFAULT 'Pending',
    created_at timestamp with time zone DEFAULT now()
);

-- Safely drop existing view if structure changed, then recreate
DROP VIEW IF EXISTS public.cro_pharma_collaboration_details CASCADE;

CREATE VIEW public.cro_pharma_collaboration_details AS
SELECT 
    c.id,
    c.cro_email,
    c.pharma_email,
    c.drug_id,
    c.initiated_by,
    c.message,
    c.status,
    c.created_at,
    d.drug_name,
    d.company_name AS pharma_company_name,
    d.therapeutic_area,
    d.phase
FROM public.cro_pharma_collaborations c
LEFT JOIN public.pharma_drugs d ON c.drug_id = d.id;

-- Enable Row Level Security (RLS) and grant open access for public demo
ALTER TABLE public.patient_advocate_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_advocate_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_doctor_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharma_drugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cro_pharma_collaborations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public full access on advocate_codes" ON public.patient_advocate_codes;
DROP POLICY IF EXISTS "Public full access on advocate_conns" ON public.patient_advocate_connections;
DROP POLICY IF EXISTS "Public full access on doctor_codes" ON public.doctor_codes;
DROP POLICY IF EXISTS "Public full access on doctor_conns" ON public.patient_doctor_connections;
DROP POLICY IF EXISTS "Public full access on pharma_drugs" ON public.pharma_drugs;
DROP POLICY IF EXISTS "Public full access on cro_collaborations" ON public.cro_pharma_collaborations;

CREATE POLICY "Public full access on advocate_codes" ON public.patient_advocate_codes FOR ALL USING (true);
CREATE POLICY "Public full access on advocate_conns" ON public.patient_advocate_connections FOR ALL USING (true);
CREATE POLICY "Public full access on doctor_codes" ON public.doctor_codes FOR ALL USING (true);
CREATE POLICY "Public full access on doctor_conns" ON public.patient_doctor_connections FOR ALL USING (true);
CREATE POLICY "Public full access on pharma_drugs" ON public.pharma_drugs FOR ALL USING (true);
CREATE POLICY "Public full access on cro_collaborations" ON public.cro_pharma_collaborations FOR ALL USING (true);
