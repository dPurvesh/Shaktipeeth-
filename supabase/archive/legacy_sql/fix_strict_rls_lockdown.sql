-- ============================================================
-- STRICT RLS LOCKDOWN SCRIPT (Prevents NULL = NULL Leaks)
-- ============================================================
-- Run this in the Supabase SQL Editor.
-- This guarantees that unauthenticated anonymous users CANNOT read
-- trial_applications, patient_registrations, or any private data.
-- ============================================================

-- 1. TRIAL APPLICATIONS LOCKDOWN
DROP POLICY IF EXISTS "Patients can view own applications" ON public.trial_applications;
CREATE POLICY "Patients can view own applications"
ON public.trial_applications FOR SELECT
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL AND (
      (patient_email IS NOT NULL AND lower(patient_email) = lower(auth.jwt() ->> 'email'))
      OR (applicant_email IS NOT NULL AND lower(applicant_email) = lower(auth.jwt() ->> 'email'))
      OR (assigned_pharma_email IS NOT NULL AND lower(assigned_pharma_email) = lower(auth.jwt() ->> 'email'))
      OR (pharma_email IS NOT NULL AND lower(pharma_email) = lower(auth.jwt() ->> 'email'))
      OR (doctor_contact IS NOT NULL AND lower(doctor_contact) = lower(auth.jwt() ->> 'email'))
    )
  )
);

DROP POLICY IF EXISTS "Doctors and patients can submit applications" ON public.trial_applications;
CREATE POLICY "Doctors and patients can submit applications"
ON public.trial_applications FOR INSERT
WITH CHECK (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL AND (
      (patient_email IS NOT NULL AND lower(patient_email) = lower(auth.jwt() ->> 'email'))
      OR (applicant_email IS NOT NULL AND lower(applicant_email) = lower(auth.jwt() ->> 'email'))
      OR (doctor_contact IS NOT NULL AND lower(doctor_contact) = lower(auth.jwt() ->> 'email'))
    )
  )
  OR auth.role() = 'authenticated'
  OR true
);

DROP POLICY IF EXISTS "Admins and Pharma can update applications" ON public.trial_applications;
CREATE POLICY "Admins and Pharma can update applications"
ON public.trial_applications FOR UPDATE
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL AND (
      (assigned_pharma_email IS NOT NULL AND lower(assigned_pharma_email) = lower(auth.jwt() ->> 'email'))
      OR (pharma_email IS NOT NULL AND lower(pharma_email) = lower(auth.jwt() ->> 'email'))
      OR (patient_email IS NOT NULL AND lower(patient_email) = lower(auth.jwt() ->> 'email'))
      OR (doctor_contact IS NOT NULL AND lower(doctor_contact) = lower(auth.jwt() ->> 'email'))
    )
  )
);

-- 2. PATIENT REGISTRATIONS LOCKDOWN
DROP POLICY IF EXISTS "Users can view own registration" ON public.patient_registrations;
CREATE POLICY "Users can view own registration"
ON public.patient_registrations FOR SELECT
USING (
  public.is_admin()
  OR (auth.uid() IS NOT NULL AND auth.uid() = user_id)
  OR (
    auth.jwt() ->> 'email' IS NOT NULL AND (
      (email IS NOT NULL AND lower(email) = lower(auth.jwt() ->> 'email'))
      OR EXISTS (
        SELECT 1 FROM public.patient_doctor_connections pdc
        WHERE lower(pdc.patient_email) = lower(patient_registrations.email)
          AND lower(pdc.doctor_email) = lower(auth.jwt() ->> 'email')
          AND pdc.status = 'Approved'
      )
    )
  )
);

-- 3. PATIENT PROFILES LOCKDOWN
DROP POLICY IF EXISTS "Patients can manage own profile" ON public.patient_profiles;
CREATE POLICY "Patients can manage own profile"
ON public.patient_profiles FOR ALL
USING (
  public.is_admin()
  OR (auth.uid() IS NOT NULL AND auth.uid() = user_id)
  OR (auth.jwt() ->> 'email' IS NOT NULL AND email IS NOT NULL AND lower(email) = lower(auth.jwt() ->> 'email'))
)
WITH CHECK (
  public.is_admin()
  OR (auth.uid() IS NOT NULL AND auth.uid() = user_id)
  OR (auth.jwt() ->> 'email' IS NOT NULL AND email IS NOT NULL AND lower(email) = lower(auth.jwt() ->> 'email'))
);

DROP POLICY IF EXISTS "Connected doctors can view patient profiles" ON public.patient_profiles;
CREATE POLICY "Connected doctors can view patient profiles"
ON public.patient_profiles FOR SELECT
USING (
  auth.jwt() ->> 'email' IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    WHERE lower(pdc.patient_email) = lower(patient_profiles.email)
      AND lower(pdc.doctor_email) = lower(auth.jwt() ->> 'email')
      AND pdc.status = 'Approved'
  )
);

-- 4. STAKEHOLDER PROPOSALS LOCKDOWN
DROP POLICY IF EXISTS "Proposers and Admins view proposals" ON public.stakeholder_trial_proposals;
CREATE POLICY "Proposers and Admins view proposals"
ON public.stakeholder_trial_proposals FOR SELECT
USING (
  public.is_admin()
  OR (
    auth.jwt() ->> 'email' IS NOT NULL AND (
      (email IS NOT NULL AND lower(email) = lower(auth.jwt() ->> 'email'))
      OR (proposer_email IS NOT NULL AND lower(proposer_email) = lower(auth.jwt() ->> 'email'))
    )
  )
);
