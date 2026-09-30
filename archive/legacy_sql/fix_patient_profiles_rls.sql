-- 1. Remove the temporary public read access
DROP POLICY IF EXISTS "Public full access" ON public.patient_profiles;

-- 2. Allow Patients to read and update their own profile
DROP POLICY IF EXISTS "Users can manage their own profile" ON public.patient_profiles;
CREATE POLICY "Users can manage their own profile" 
ON public.patient_profiles FOR ALL 
USING (auth.uid() = user_id) 
WITH CHECK (auth.uid() = user_id);

-- 3. Allow Doctors to read connected patient profiles
DROP POLICY IF EXISTS "Doctors can view connected patient profiles" ON public.patient_profiles;
CREATE POLICY "Doctors can view connected patient profiles"
ON public.patient_profiles FOR SELECT
USING (
  exists (
    select 1 from public.patient_doctor_connections pdc
    where lower(pdc.patient_email) = lower(patient_profiles.email)
    and lower(pdc.doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    and pdc.status = 'Approved'
  )
);

-- 4. Allow Advocates to read connected patient profiles
DROP POLICY IF EXISTS "Advocates can view connected patient profiles" ON public.patient_profiles;
CREATE POLICY "Advocates can view connected patient profiles"
ON public.patient_profiles FOR SELECT
USING (
  exists (
    select 1 from public.patient_advocate_connections pac
    where lower(pac.patient_email) = lower(patient_profiles.email)
    and lower(pac.advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    and pac.status = 'Approved'
  )
);
