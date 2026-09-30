-- ============================================================
-- Migration 4: Strict Row Level Security Policies
-- ============================================================

-- 1. Enable RLS on all tables
ALTER TABLE public.trials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharma_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cro_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_advocate_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_doctor_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_advocate_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_advocate_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treatment_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharma_drugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cro_pharma_collaborations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stakeholder_trial_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;

-- 2. Drop all insecure wildcard policies
DROP POLICY IF EXISTS "Public full access" ON public.trials;
DROP POLICY IF EXISTS "Public full access" ON public.patient_profiles;
DROP POLICY IF EXISTS "Public full access" ON public.patient_bookmarks;
DROP POLICY IF EXISTS "Public full access" ON public.trial_applications;
DROP POLICY IF EXISTS "Public full access" ON public.doctor_codes;
DROP POLICY IF EXISTS "Public full access" ON public.patient_advocate_codes;
DROP POLICY IF EXISTS "Public full access" ON public.patient_doctor_connections;
DROP POLICY IF EXISTS "Public full access" ON public.patient_advocate_connections;
DROP POLICY IF EXISTS "Public full access" ON public.doctor_verifications;
DROP POLICY IF EXISTS "Public full access" ON public.pharma_verifications;
DROP POLICY IF EXISTS "Public full access" ON public.cro_verifications;
DROP POLICY IF EXISTS "Public full access" ON public.patient_advocate_verifications;
DROP POLICY IF EXISTS "Public full access" ON public.pharma_drugs;
DROP POLICY IF EXISTS "Public full access" ON public.cro_pharma_collaborations;
DROP POLICY IF EXISTS "Public full access" ON public.stakeholder_trial_proposals;
DROP POLICY IF EXISTS "Public full access" ON public.membership_applications;
DROP POLICY IF EXISTS "Public full access" ON public.contact_messages;
DROP POLICY IF EXISTS "Public full access" ON public.news_items;
DROP POLICY IF EXISTS "Public full access" ON public.resources;
DROP POLICY IF EXISTS "Public read access for registrations" ON public.patient_registrations;
DROP POLICY IF EXISTS "Anyone can read doctor codes" ON public.doctor_codes;
DROP POLICY IF EXISTS "Anyone can read advocate codes" ON public.patient_advocate_codes;
DROP POLICY IF EXISTS "CROs can read all drugs" ON public.pharma_drugs;
DROP POLICY IF EXISTS "advocate_conns" ON public.patient_advocate_connections;
DROP POLICY IF EXISTS "doctor_conns" ON public.patient_doctor_connections;

-- 3. Patient Registrations
DROP POLICY IF EXISTS "Public can register with consent" ON public.patient_registrations;
CREATE POLICY "Public can register with consent"
ON public.patient_registrations FOR INSERT
WITH CHECK (consent = true);

DROP POLICY IF EXISTS "Users can view own registration" ON public.patient_registrations;
CREATE POLICY "Users can view own registration"
ON public.patient_registrations FOR SELECT
USING (
  auth.uid() = user_id
  OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    WHERE lower(pdc.patient_email) = lower(patient_registrations.email)
      AND lower(pdc.doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND pdc.status = 'Approved'
  )
);

DROP POLICY IF EXISTS "Users can update own registration" ON public.patient_registrations;
CREATE POLICY "Users can update own registration"
ON public.patient_registrations FOR UPDATE
USING (
  auth.uid() = user_id
  OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- 4. Patient Profiles
DROP POLICY IF EXISTS "Patients can manage own profile" ON public.patient_profiles;
CREATE POLICY "Patients can manage own profile"
ON public.patient_profiles FOR ALL
USING (
  auth.uid() = user_id
  OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
)
WITH CHECK (
  auth.uid() = user_id
  OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Connected doctors can view patient profiles" ON public.patient_profiles;
CREATE POLICY "Connected doctors can view patient profiles"
ON public.patient_profiles FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    WHERE lower(pdc.patient_email) = lower(patient_profiles.email)
      AND lower(pdc.doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND pdc.status = 'Approved'
  )
);

-- 5. Trial Applications
DROP POLICY IF EXISTS "Patients can view own applications" ON public.trial_applications;
CREATE POLICY "Patients can view own applications"
ON public.trial_applications FOR SELECT
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(applicant_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_contact) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(assigned_pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Doctors and patients can submit applications" ON public.trial_applications;
CREATE POLICY "Doctors and patients can submit applications"
ON public.trial_applications FOR INSERT
WITH CHECK (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(applicant_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_contact) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins and Pharma can update applications" ON public.trial_applications;
CREATE POLICY "Admins and Pharma can update applications"
ON public.trial_applications FOR UPDATE
USING (
  public.is_admin()
  OR lower(assigned_pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_contact) = lower(coalesce(auth.jwt() ->> 'email', ''))
);

-- 6. Trials (Public read for active/published)
DROP POLICY IF EXISTS "Public can view active trials" ON public.trials;
CREATE POLICY "Public can view active trials"
ON public.trials FOR SELECT
USING (is_published IS NOT FALSE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage trials" ON public.trials;
CREATE POLICY "Admins can manage trials"
ON public.trials FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 7. Verification Tables (Doctor, Pharma, CRO, Advocate)
DROP POLICY IF EXISTS "Doctors can submit verification" ON public.doctor_verifications;
CREATE POLICY "Doctors can submit verification"
ON public.doctor_verifications FOR INSERT
WITH CHECK (consent = true);

DROP POLICY IF EXISTS "Doctors can view own verification" ON public.doctor_verifications;
CREATE POLICY "Doctors can view own verification"
ON public.doctor_verifications FOR SELECT
USING (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR status = 'Approved'
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins can update doctor verifications" ON public.doctor_verifications;
CREATE POLICY "Admins can update doctor verifications"
ON public.doctor_verifications FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Pharma can submit verification" ON public.pharma_verifications;
CREATE POLICY "Pharma can submit verification"
ON public.pharma_verifications FOR INSERT
WITH CHECK (consent = true);

DROP POLICY IF EXISTS "Pharma can view own verification" ON public.pharma_verifications;
CREATE POLICY "Pharma can view own verification"
ON public.pharma_verifications FOR SELECT
USING (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins can manage pharma verifications" ON public.pharma_verifications;
CREATE POLICY "Admins can manage pharma verifications"
ON public.pharma_verifications FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "CRO can submit verification" ON public.cro_verifications;
CREATE POLICY "CRO can submit verification"
ON public.cro_verifications FOR INSERT
WITH CHECK (consent = true);

DROP POLICY IF EXISTS "CRO can view own verification" ON public.cro_verifications;
CREATE POLICY "CRO can view own verification"
ON public.cro_verifications FOR SELECT
USING (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins can manage cro verifications" ON public.cro_verifications;
CREATE POLICY "Admins can manage cro verifications"
ON public.cro_verifications FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Advocates can submit verification" ON public.patient_advocate_verifications;
CREATE POLICY "Advocates can submit verification"
ON public.patient_advocate_verifications FOR INSERT
WITH CHECK (consent = true);

DROP POLICY IF EXISTS "Advocates can view own verification" ON public.patient_advocate_verifications;
CREATE POLICY "Advocates can view own verification"
ON public.patient_advocate_verifications FOR SELECT
USING (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR status = 'Approved'
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Admins can manage advocate verifications" ON public.patient_advocate_verifications;
CREATE POLICY "Admins can manage advocate verifications"
ON public.patient_advocate_verifications FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 8. Doctor & Advocate Referral Codes
DROP POLICY IF EXISTS "Anyone can look up doctor code" ON public.doctor_codes;
CREATE POLICY "Anyone can look up doctor code"
ON public.doctor_codes FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Doctors can insert own code" ON public.doctor_codes;
CREATE POLICY "Doctors can insert own code"
ON public.doctor_codes FOR INSERT
WITH CHECK (
  lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Anyone can look up advocate code" ON public.patient_advocate_codes;
CREATE POLICY "Anyone can look up advocate code"
ON public.patient_advocate_codes FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Advocates can insert own code" ON public.patient_advocate_codes;
CREATE POLICY "Advocates can insert own code"
ON public.patient_advocate_codes FOR INSERT
WITH CHECK (
  lower(advocate_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- 9. Connections & Consents
DROP POLICY IF EXISTS "Involved parties can view doctor connections" ON public.patient_doctor_connections;
CREATE POLICY "Involved parties can view doctor connections"
ON public.patient_doctor_connections FOR SELECT
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Involved parties can insert doctor connections" ON public.patient_doctor_connections;
CREATE POLICY "Involved parties can insert doctor connections"
ON public.patient_doctor_connections FOR INSERT
WITH CHECK (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Involved parties can update doctor connections" ON public.patient_doctor_connections;
CREATE POLICY "Involved parties can update doctor connections"
ON public.patient_doctor_connections FOR UPDATE
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Involved parties can view consents" ON public.patient_consents;
CREATE POLICY "Involved parties can view consents"
ON public.patient_consents FOR SELECT
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Doctors can request consent" ON public.patient_consents;
CREATE POLICY "Doctors can request consent"
ON public.patient_consents FOR INSERT
WITH CHECK (
  lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Patients and doctors can update consent" ON public.patient_consents;
CREATE POLICY "Patients and doctors can update consent"
ON public.patient_consents FOR UPDATE
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

-- 10. Treatments, Medical Docs, Notifications
DROP POLICY IF EXISTS "Involved parties can view treatment logs" ON public.treatment_logs;
CREATE POLICY "Involved parties can view treatment logs"
ON public.treatment_logs FOR SELECT
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Doctors can insert treatment logs" ON public.treatment_logs;
CREATE POLICY "Doctors can insert treatment logs"
ON public.treatment_logs FOR INSERT
WITH CHECK (
  lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Involved parties can view medical docs" ON public.medical_documents;
CREATE POLICY "Involved parties can view medical docs"
ON public.medical_documents FOR SELECT
USING (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    WHERE lower(pdc.patient_email) = lower(medical_documents.patient_email)
      AND lower(pdc.doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND pdc.status = 'Approved'
  )
);

DROP POLICY IF EXISTS "Patients and doctors can insert medical docs" ON public.medical_documents;
CREATE POLICY "Patients and doctors can insert medical docs"
ON public.medical_documents FOR INSERT
WITH CHECK (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    WHERE lower(pdc.patient_email) = lower(medical_documents.patient_email)
      AND lower(pdc.doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND pdc.status = 'Approved'
  )
);

DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications"
ON public.notifications FOR SELECT
USING (
  lower(recipient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications"
ON public.notifications FOR UPDATE
USING (
  lower(recipient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Authenticated users can create notifications" ON public.notifications;
CREATE POLICY "Authenticated users can create notifications"
ON public.notifications FOR INSERT
WITH CHECK (true);

-- 11. Pharma Drugs & Public Forms
DROP POLICY IF EXISTS "Pharma and CRO can view drugs" ON public.pharma_drugs;
CREATE POLICY "Pharma and CRO can view drugs"
ON public.pharma_drugs FOR SELECT
USING (
  lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR seeking_cro = true
  OR status = 'Available'
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Pharma can manage own drugs" ON public.pharma_drugs;
CREATE POLICY "Pharma can manage own drugs"
ON public.pharma_drugs FOR ALL
USING (
  lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
)
WITH CHECK (
  lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Public can view news items" ON public.news_items;
CREATE POLICY "Public can view news items"
ON public.news_items FOR SELECT
USING (published IS NOT FALSE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage news items" ON public.news_items;
CREATE POLICY "Admins can manage news items"
ON public.news_items FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can view resources" ON public.resources;
CREATE POLICY "Public can view resources"
ON public.resources FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Admins can manage resources" ON public.resources;
CREATE POLICY "Admins can manage resources"
ON public.resources FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can submit contact messages" ON public.contact_messages;
CREATE POLICY "Public can submit contact messages"
ON public.contact_messages FOR INSERT
WITH CHECK (consent = true);

DROP POLICY IF EXISTS "Admins can manage contact messages" ON public.contact_messages;
CREATE POLICY "Admins can manage contact messages"
ON public.contact_messages FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can submit membership application" ON public.membership_applications;
CREATE POLICY "Public can submit membership application"
ON public.membership_applications FOR INSERT
WITH CHECK (consent = true);

DROP POLICY IF EXISTS "Admins can manage membership applications" ON public.membership_applications;
CREATE POLICY "Admins can manage membership applications"
ON public.membership_applications FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());
