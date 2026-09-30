-- ==============================================================================
-- MIGRATION: 20260927000002_standardize_doctor_role.sql
-- Standardize Role Name to "Doctor" Everywhere
-- ==============================================================================

-- 1. Standardize user_metadata role from "Investigator" to "Doctor"
UPDATE auth.users
SET raw_user_meta_data = jsonb_set(
  coalesce(raw_user_meta_data, '{}'::jsonb),
  '{role}',
  '"Doctor"'::jsonb
)
WHERE raw_user_meta_data->>'role' = 'Investigator';

-- 2. Standardize app_metadata role from "Investigator" to "Doctor" (if any)
UPDATE auth.users
SET raw_app_meta_data = jsonb_set(
  coalesce(raw_app_meta_data, '{}'::jsonb),
  '{role}',
  '"Doctor"'::jsonb
)
WHERE raw_app_meta_data->>'role' = 'Investigator';

-- 3. Standardize trial_applications.applicant_type from "Investigator" to "Doctor" (if any)
UPDATE public.trial_applications
SET applicant_type = 'Doctor'
WHERE applicant_type = 'Investigator';

-- 4. Verification query
SELECT
  id,
  email,
  raw_user_meta_data->>'role' as user_role,
  raw_app_meta_data->>'role' as app_role
FROM auth.users
WHERE raw_user_meta_data->>'role' = 'Doctor' OR raw_app_meta_data->>'role' = 'Doctor';
