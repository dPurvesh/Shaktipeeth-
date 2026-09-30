-- This script fixes any accounts that were accidentally assigned the 'Investigator' role 
-- in auth.users during the time when the signUpStakeholder function had a bug.
-- It updates their user_metadata role based on which verification table they are in.

UPDATE auth.users
SET raw_user_meta_data = jsonb_set(raw_user_meta_data, '{role}', '"CRO"')
WHERE email IN (
  SELECT email FROM public.cro_verifications
);

UPDATE auth.users
SET raw_user_meta_data = jsonb_set(raw_user_meta_data, '{role}', '"Pharma Company"')
WHERE email IN (
  SELECT email FROM public.pharma_verifications
);

UPDATE auth.users
SET raw_user_meta_data = jsonb_set(raw_user_meta_data, '{role}', '"Patient Advocate"')
WHERE email IN (
  SELECT email FROM public.patient_advocate_verifications
);
