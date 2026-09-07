-- Bring existing patient_profiles tables created by early versions of the
-- application up to date with the fields used by the current patient portal.
-- Safe to run more than once in the Supabase SQL Editor.

ALTER TABLE public.patient_profiles
  ADD COLUMN IF NOT EXISTS full_name text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS date_of_birth text,
  ADD COLUMN IF NOT EXISTS gender text,
  ADD COLUMN IF NOT EXISTS contact_number text,
  ADD COLUMN IF NOT EXISTS state text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS blood_group text,
  ADD COLUMN IF NOT EXISTS allergies text,
  ADD COLUMN IF NOT EXISTS current_medications text,
  ADD COLUMN IF NOT EXISTS emergency_contact_name text,
  ADD COLUMN IF NOT EXISTS emergency_contact_phone text,
  ADD COLUMN IF NOT EXISTS emergency_contact_relation text,
  ADD COLUMN IF NOT EXISTS diagnosis text,
  ADD COLUMN IF NOT EXISTS cancer_stage text,
  ADD COLUMN IF NOT EXISTS date_diagnosed date,
  ADD COLUMN IF NOT EXISTS document_path text,
  ADD COLUMN IF NOT EXISTS extracted_info text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- The patient portal upserts profiles by user_id, so it must remain unique.
CREATE UNIQUE INDEX IF NOT EXISTS patient_profiles_user_id_unique
  ON public.patient_profiles (user_id);

-- Keep the timestamp accurate whenever a profile is edited.
CREATE OR REPLACE FUNCTION public.set_patient_profile_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS patient_profiles_set_updated_at ON public.patient_profiles;
CREATE TRIGGER patient_profiles_set_updated_at
BEFORE UPDATE ON public.patient_profiles
FOR EACH ROW EXECUTE FUNCTION public.set_patient_profile_updated_at();
