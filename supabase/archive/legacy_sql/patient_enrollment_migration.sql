-- Migration script to update trial_applications table for Patient Enrollment workflow

ALTER TABLE public.trial_applications 
ADD COLUMN IF NOT EXISTS applicant_type text NOT NULL DEFAULT 'Doctor';

ALTER TABLE public.trial_applications 
ADD COLUMN IF NOT EXISTS applicant_email text;

ALTER TABLE public.trial_applications 
ADD COLUMN IF NOT EXISTS pharma_email text;

ALTER TABLE public.trial_applications 
ADD COLUMN IF NOT EXISTS age text;

ALTER TABLE public.trial_applications 
ADD COLUMN IF NOT EXISTS gender text;

ALTER TABLE public.trial_applications 
ADD COLUMN IF NOT EXISTS cancer_type text;

ALTER TABLE public.trial_applications 
ADD COLUMN IF NOT EXISTS cancer_stage text;

ALTER TABLE public.trial_applications 
ADD COLUMN IF NOT EXISTS biomarkers text;

ALTER TABLE public.trial_applications 
ADD COLUMN IF NOT EXISTS prior_treatments text;

ALTER TABLE public.trial_applications 
ADD COLUMN IF NOT EXISTS performance_status text;

ALTER TABLE public.trial_applications 
ADD COLUMN IF NOT EXISTS rejection_reason text;
