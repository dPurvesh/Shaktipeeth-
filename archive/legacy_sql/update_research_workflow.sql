-- 1. Update pharma_drugs to support the new 'Internal' -> 'Approved' workflow
ALTER TABLE public.pharma_drugs 
ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'Internal';

-- 2. Update cro_pharma_collaborations to capture new pitch metrics and assigned doctors
ALTER TABLE public.cro_pharma_collaborations 
ADD COLUMN IF NOT EXISTS number_of_doctors integer DEFAULT 0;

ALTER TABLE public.cro_pharma_collaborations 
ADD COLUMN IF NOT EXISTS assigned_doctors text;

-- 3. Update existing drugs to be 'Approved for Research' so they don't disappear from the CRO dashboard
UPDATE public.pharma_drugs 
SET status = 'Approved for Research' 
WHERE status = 'Internal';
