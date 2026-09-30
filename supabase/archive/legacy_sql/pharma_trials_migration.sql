-- Migration script to update trials table for Pharma Trial Proposal workflow

ALTER TABLE public.trials 
ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'Approved';

ALTER TABLE public.trials
ADD COLUMN IF NOT EXISTS proposer_email text;

-- Existing trials should be considered 'Approved' since they were created by Admins
UPDATE public.trials SET approval_status = 'Approved' WHERE approval_status IS NULL;
