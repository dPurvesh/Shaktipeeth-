-- Migration script to update pharma_drugs table with Target Indication and Mechanism of Action

ALTER TABLE public.pharma_drugs 
ADD COLUMN IF NOT EXISTS target_indication text;

ALTER TABLE public.pharma_drugs 
ADD COLUMN IF NOT EXISTS mechanism_of_action text;
