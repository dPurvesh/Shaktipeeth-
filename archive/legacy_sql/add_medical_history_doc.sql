-- Add medical_history_doc to trial_applications

ALTER TABLE public.trial_applications
ADD COLUMN IF NOT EXISTS medical_history_doc text;
