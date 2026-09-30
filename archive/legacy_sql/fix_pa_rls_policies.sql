-- Allow Patient Advocates to read connected patient registrations
DROP POLICY IF EXISTS "Advocates can view connected patient registrations" ON public.patient_registrations;
CREATE POLICY "Advocates can view connected patient registrations"
ON public.patient_registrations FOR SELECT
USING (
  exists (
    select 1 from public.patient_advocate_connections pac
    where lower(pac.patient_email) = lower(patient_registrations.email)
    and lower(pac.advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    and (pac.status = 'Accepted' OR pac.status = 'Approved')
  )
);

-- Allow Patient Advocates to read connected patient profiles
DROP POLICY IF EXISTS "Advocates can view connected patient profiles" ON public.patient_profiles;
CREATE POLICY "Advocates can view connected patient profiles"
ON public.patient_profiles FOR SELECT
USING (
  exists (
    select 1 from public.patient_advocate_connections pac
    where lower(pac.patient_email) = lower(patient_profiles.email)
    and lower(pac.advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    and (pac.status = 'Accepted' OR pac.status = 'Approved')
  )
);
