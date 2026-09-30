-- 1. Allow Advocates to read the patient_registrations table for patients they are connected with
DROP POLICY IF EXISTS "Advocates can read their connected patients" ON public.patient_registrations;
CREATE POLICY "Advocates can read their connected patients" ON public.patient_registrations
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.patient_advocate_connections pac
    WHERE lower(pac.patient_email) = lower(patient_registrations.email)
    AND lower(pac.advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    AND pac.status = 'Approved'
  )
);

-- 2. Allow Advocates to read patient_doctor_connections on behalf of their patients
DROP POLICY IF EXISTS "Advocates can read doctor connections for their patients" ON public.patient_doctor_connections;
CREATE POLICY "Advocates can read doctor connections for their patients" ON public.patient_doctor_connections
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.patient_advocate_connections pac
    WHERE lower(pac.patient_email) = lower(patient_doctor_connections.patient_email)
    AND lower(pac.advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    AND pac.status = 'Approved'
  )
);

-- 3. Allow Advocates to create connections in patient_doctor_connections on behalf of their patients
DROP POLICY IF EXISTS "Advocates can create doctor connections for their patients" ON public.patient_doctor_connections;
CREATE POLICY "Advocates can create doctor connections for their patients" ON public.patient_doctor_connections
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.patient_advocate_connections pac
    WHERE lower(pac.patient_email) = lower(patient_email)
    AND lower(pac.advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    AND pac.status = 'Approved'
  )
);

-- 4. Allow all authenticated users to read basic doctor_verifications data (so Advocate Dashboard displays doctor names)
DROP POLICY IF EXISTS "Anyone can view verified doctors" ON public.doctor_verifications;
CREATE POLICY "Anyone can view verified doctors" ON public.doctor_verifications 
FOR SELECT USING (
  status = 'Approved'
);
