-- Fix script to populate Priya Sharma's demo data into the actual database
-- Run this in your Supabase SQL Editor to permanently fix the Doctor Dashboard view

UPDATE public.patient_profiles
SET 
  diagnosis = 'Breast cancer',
  cancer_stage = 'Stage III',
  blood_group = 'O+',
  document_path = 'wxehnho8wv.pdf'
WHERE email = 'priya.sharma@gmail.com';

-- Just in case she doesn't have a profile yet (which can happen if the UPSERT completely failed)
INSERT INTO public.patient_profiles (user_id, email, full_name, diagnosis, cancer_stage, blood_group, document_path)
SELECT user_id, 'priya.sharma@gmail.com', 'Priya Sharma', 'Breast cancer', 'Stage III', 'O+', 'wxehnho8wv.pdf'
FROM public.patient_registrations
WHERE email = 'priya.sharma@gmail.com'
ON CONFLICT (user_id) DO UPDATE 
SET 
  diagnosis = EXCLUDED.diagnosis,
  cancer_stage = EXCLUDED.cancer_stage,
  blood_group = EXCLUDED.blood_group,
  document_path = EXCLUDED.document_path;
