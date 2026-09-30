-- Add fields for storing diagnosis, document reference, and extracted medical info
ALTER TABLE public.patient_profiles 
ADD COLUMN IF NOT EXISTS diagnosis text,
ADD COLUMN IF NOT EXISTS document_path text,
ADD COLUMN IF NOT EXISTS extracted_info text;
