-- ==============================================================================
-- MIGRATION 0010: RLS Policy Consolidation, InitPlan Optimization & Hygiene
-- Target: SHAKTIPEETH 1.0 (mxauxqzrhsxonaxuhhld)
-- Fixes: auth_rls_initplan (103 -> 0), multiple_permissive_policies (316 -> ~0),
--        duplicate_index on patient_profiles, news-media bucket limits,
--        and remaining INSERT RLS guards on advocate connections & applications.
-- Note: Does NOT modify auth users, passwords, or auth settings.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. STORAGE & INDEX HYGIENE
-- ------------------------------------------------------------------------------

UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
WHERE id = 'news-media';

DROP INDEX IF EXISTS public.patient_profiles_user_id_unique;

-- ------------------------------------------------------------------------------
-- 2. CONSOLIDATED, INITPLAN-SAFE RLS POLICIES (1 policy per table/action)
-- ------------------------------------------------------------------------------

-- --- advocate_doctor_recommendations ---
DROP POLICY IF EXISTS "Advocate inserts recommendations" ON public.advocate_doctor_recommendations;
DROP POLICY IF EXISTS "Advocate manages their recommendations" ON public.advocate_doctor_recommendations;
DROP POLICY IF EXISTS "Patient and advocate view recommendations" ON public.advocate_doctor_recommendations;
DROP POLICY IF EXISTS "Patient reads own recommendations" ON public.advocate_doctor_recommendations;
DROP POLICY IF EXISTS "Patient updates own recommendations" ON public.advocate_doctor_recommendations;
DROP POLICY IF EXISTS "Patient updates recommendations" ON public.advocate_doctor_recommendations;

CREATE POLICY "advocate_doctor_recs_select" ON public.advocate_doctor_recommendations
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR lower(patient_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR lower(advocate_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);

CREATE POLICY "advocate_doctor_recs_insert" ON public.advocate_doctor_recommendations
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR lower(advocate_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);

CREATE POLICY "advocate_doctor_recs_update" ON public.advocate_doctor_recommendations
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR lower(patient_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR lower(advocate_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
)
WITH CHECK (
  public.is_admin()
  OR lower(patient_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR lower(advocate_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);

CREATE POLICY "advocate_doctor_recs_delete" ON public.advocate_doctor_recommendations
FOR DELETE TO authenticated
USING (
  public.is_admin()
  OR lower(advocate_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);

-- --- audit_logs ---
DROP POLICY IF EXISTS "Admins view audit logs" ON public.audit_logs;
CREATE POLICY "audit_logs_select_admin" ON public.audit_logs
FOR SELECT TO authenticated
USING (public.is_admin());

-- --- consortium_events ---
DROP POLICY IF EXISTS "Admins can manage consortium events" ON public.consortium_events;
DROP POLICY IF EXISTS "Public can view published consortium events" ON public.consortium_events;
CREATE POLICY "consortium_events_select" ON public.consortium_events
FOR SELECT TO anon, authenticated
USING (status = 'published' OR public.is_admin());
CREATE POLICY "consortium_events_insert_admin" ON public.consortium_events
FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "consortium_events_update_admin" ON public.consortium_events
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "consortium_events_delete_admin" ON public.consortium_events
FOR DELETE TO authenticated USING (public.is_admin());

-- --- contact_messages ---
DROP POLICY IF EXISTS "Admins can manage contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can read contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Anyone can submit contact messages" ON public.contact_messages;
CREATE POLICY "contact_messages_select_admin" ON public.contact_messages
FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "contact_messages_insert_public" ON public.contact_messages
FOR INSERT TO anon, authenticated WITH CHECK (consent IS TRUE);
CREATE POLICY "contact_messages_update_admin" ON public.contact_messages
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "contact_messages_delete_admin" ON public.contact_messages
FOR DELETE TO authenticated USING (public.is_admin());

-- --- cro_doctor_invitations ---
DROP POLICY IF EXISTS "Admin manages CRO invitations" ON public.cro_doctor_invitations;
DROP POLICY IF EXISTS "CRO inserts assigned invitations" ON public.cro_doctor_invitations;
DROP POLICY IF EXISTS "CRO reads own invitations" ON public.cro_doctor_invitations;
DROP POLICY IF EXISTS "CRO updates assigned invitations" ON public.cro_doctor_invitations;
DROP POLICY IF EXISTS "Doctors read own CRO invitations" ON public.cro_doctor_invitations;
DROP POLICY IF EXISTS "Doctors respond to own CRO invitations" ON public.cro_doctor_invitations;

CREATE POLICY "cro_doctor_invitations_select" ON public.cro_doctor_invitations
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR cro_id IN (
    SELECT id FROM public.cro_verifications
    WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')) AND status = 'Approved'
  )
  OR doctor_id IN (
    SELECT id FROM public.doctor_verifications
    WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')) AND status = 'Approved'
  )
);

CREATE POLICY "cro_doctor_invitations_insert" ON public.cro_doctor_invitations
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    cro_id IN (
      SELECT id FROM public.cro_verifications
      WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')) AND status = 'Approved'
    )
    AND EXISTS (
      SELECT 1 FROM public.trial_cro_assignments a
      WHERE a.trial_id = cro_doctor_invitations.trial_id
        AND a.cro_id = cro_doctor_invitations.cro_id
        AND a.status = 'Active'
    )
    AND EXISTS (
      SELECT 1 FROM public.doctor_verifications d
      WHERE d.id = cro_doctor_invitations.doctor_id AND d.status = 'Approved'
    )
  )
);

CREATE POLICY "cro_doctor_invitations_update" ON public.cro_doctor_invitations
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR cro_id IN (
    SELECT id FROM public.cro_verifications
    WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')) AND status = 'Approved'
  )
  OR doctor_id IN (
    SELECT id FROM public.doctor_verifications
    WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')) AND status = 'Approved'
  )
)
WITH CHECK (
  public.is_admin()
  OR cro_id IN (
    SELECT id FROM public.cro_verifications
    WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')) AND status = 'Approved'
  )
  OR doctor_id IN (
    SELECT id FROM public.doctor_verifications
    WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')) AND status = 'Approved'
  )
);

CREATE POLICY "cro_doctor_invitations_delete_admin" ON public.cro_doctor_invitations
FOR DELETE TO authenticated USING (public.is_admin());

-- --- cro_pharma_collaborations ---
DROP POLICY IF EXISTS "Approved doctors can view accepted research collaborations" ON public.cro_pharma_collaborations;
DROP POLICY IF EXISTS "CRO and Pharma insert collaborations" ON public.cro_pharma_collaborations;
DROP POLICY IF EXISTS "CRO and Pharma update collaborations" ON public.cro_pharma_collaborations;
DROP POLICY IF EXISTS "CRO and Pharma view collaborations" ON public.cro_pharma_collaborations;
DROP POLICY IF EXISTS "CRO can insert collaborations" ON public.cro_pharma_collaborations;
DROP POLICY IF EXISTS "CRO can update their collaborations" ON public.cro_pharma_collaborations;
DROP POLICY IF EXISTS "CRO can view their collaborations" ON public.cro_pharma_collaborations;
DROP POLICY IF EXISTS "Doctors can view active research collaborations" ON public.cro_pharma_collaborations;
DROP POLICY IF EXISTS "Pharma can insert collaborations" ON public.cro_pharma_collaborations;
DROP POLICY IF EXISTS "Pharma can update their collaborations" ON public.cro_pharma_collaborations;
DROP POLICY IF EXISTS "Pharma can view their collaborations" ON public.cro_pharma_collaborations;

CREATE POLICY "cro_pharma_collab_select" ON public.cro_pharma_collaborations
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR lower(cro_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR (
    status = 'Accepted'
    AND EXISTS (
      SELECT 1 FROM public.doctor_verifications dv
      WHERE lower(dv.email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
        AND lower(dv.status) = 'approved'
    )
  )
);

CREATE POLICY "cro_pharma_collab_insert" ON public.cro_pharma_collaborations
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR lower(cro_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);

CREATE POLICY "cro_pharma_collab_update" ON public.cro_pharma_collaborations
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR lower(cro_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
)
WITH CHECK (
  public.is_admin()
  OR lower(cro_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);

CREATE POLICY "cro_pharma_collab_delete_admin" ON public.cro_pharma_collaborations
FOR DELETE TO authenticated USING (public.is_admin());

-- --- cro_research_applications ---
DROP POLICY IF EXISTS "Admin full access to research applications" ON public.cro_research_applications;
DROP POLICY IF EXISTS "Approved doctors can apply to research" ON public.cro_research_applications;
DROP POLICY IF EXISTS "CRO can review applications" ON public.cro_research_applications;
DROP POLICY IF EXISTS "CROs can update applications for their collaborations" ON public.cro_research_applications;
DROP POLICY IF EXISTS "CROs can view applications for their collaborations" ON public.cro_research_applications;
DROP POLICY IF EXISTS "Doctors and Stakeholders can view applications" ON public.cro_research_applications;
DROP POLICY IF EXISTS "Doctors can apply to research" ON public.cro_research_applications;
DROP POLICY IF EXISTS "Doctors can view own applications" ON public.cro_research_applications;
DROP POLICY IF EXISTS "Pharma can view applications for their collaborations" ON public.cro_research_applications;

CREATE POLICY "cro_research_apps_select" ON public.cro_research_applications
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR lower(doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR EXISTS (
    SELECT 1 FROM public.cro_pharma_collaborations c
    WHERE c.id = cro_research_applications.collaboration_id
      AND (
        lower(c.cro_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
        OR lower(c.pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
      )
  )
);

CREATE POLICY "cro_research_apps_insert" ON public.cro_research_applications
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    lower(doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
    AND EXISTS (
      SELECT 1 FROM public.doctor_verifications dv
      WHERE lower(dv.email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
        AND dv.status = 'Approved'
    )
  )
);

CREATE POLICY "cro_research_apps_update" ON public.cro_research_applications
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.cro_pharma_collaborations c
    WHERE c.id = cro_research_applications.collaboration_id
      AND lower(c.cro_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  )
)
WITH CHECK (
  public.is_admin()
  OR EXISTS (
    SELECT 1 FROM public.cro_pharma_collaborations c
    WHERE c.id = cro_research_applications.collaboration_id
      AND lower(c.cro_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  )
);

CREATE POLICY "cro_research_apps_delete_admin" ON public.cro_research_applications
FOR DELETE TO authenticated USING (public.is_admin());

-- --- cro_verifications ---
DROP POLICY IF EXISTS "Admins can manage cro verifications" ON public.cro_verifications;
DROP POLICY IF EXISTS "CRO can submit verification" ON public.cro_verifications;
DROP POLICY IF EXISTS "CRO verifications select policy" ON public.cro_verifications;
DROP POLICY IF EXISTS "Pharma can view CRO applicants" ON public.cro_verifications;
DROP POLICY IF EXISTS "Users can read their own cro verification" ON public.cro_verifications;

CREATE POLICY "cro_verifications_select" ON public.cro_verifications
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND lower(email) = lower((SELECT auth.jwt() ->> 'email')))
  OR public.check_pharma_cro_request(id)
);

CREATE POLICY "cro_verifications_insert" ON public.cro_verifications
FOR INSERT TO anon, authenticated
WITH CHECK (
  public.is_admin()
  OR (
    COALESCE(status, 'Pending') = 'Pending'
    AND ((SELECT auth.jwt() ->> 'email') IS NULL OR lower(email) = lower((SELECT auth.jwt() ->> 'email')))
  )
);

CREATE POLICY "cro_verifications_update_admin" ON public.cro_verifications
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "cro_verifications_delete_admin" ON public.cro_verifications
FOR DELETE TO authenticated USING (public.is_admin());

-- --- doctor_verifications ---
DROP POLICY IF EXISTS "Admins can manage doctor verifications" ON public.doctor_verifications;
DROP POLICY IF EXISTS "Admins can update doctor verifications" ON public.doctor_verifications;
DROP POLICY IF EXISTS "Doctor verifications select policy" ON public.doctor_verifications;
DROP POLICY IF EXISTS "Doctors can submit verification" ON public.doctor_verifications;
DROP POLICY IF EXISTS "Users can read their own doctor verification" ON public.doctor_verifications;

CREATE POLICY "doctor_verifications_select" ON public.doctor_verifications
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND lower(email) = lower((SELECT auth.jwt() ->> 'email')))
);

CREATE POLICY "doctor_verifications_insert" ON public.doctor_verifications
FOR INSERT TO anon, authenticated
WITH CHECK (
  public.is_admin()
  OR (
    COALESCE(status, 'Pending') = 'Pending'
    AND ((SELECT auth.jwt() ->> 'email') IS NULL OR lower(email) = lower((SELECT auth.jwt() ->> 'email')))
  )
);

CREATE POLICY "doctor_verifications_update_admin" ON public.doctor_verifications
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "doctor_verifications_delete_admin" ON public.doctor_verifications
FOR DELETE TO authenticated USING (public.is_admin());

-- --- pharma_verifications ---
DROP POLICY IF EXISTS "Admins can manage pharma verifications" ON public.pharma_verifications;
DROP POLICY IF EXISTS "Pharma can submit verification" ON public.pharma_verifications;
DROP POLICY IF EXISTS "Pharma verifications select policy" ON public.pharma_verifications;
DROP POLICY IF EXISTS "Users can read their own pharma verification" ON public.pharma_verifications;

CREATE POLICY "pharma_verifications_select" ON public.pharma_verifications
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND lower(email) = lower((SELECT auth.jwt() ->> 'email')))
);

CREATE POLICY "pharma_verifications_insert" ON public.pharma_verifications
FOR INSERT TO anon, authenticated
WITH CHECK (
  public.is_admin()
  OR (
    COALESCE(status, 'Pending') = 'Pending'
    AND ((SELECT auth.jwt() ->> 'email') IS NULL OR lower(email) = lower((SELECT auth.jwt() ->> 'email')))
  )
);

CREATE POLICY "pharma_verifications_update_admin" ON public.pharma_verifications
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "pharma_verifications_delete_admin" ON public.pharma_verifications
FOR DELETE TO authenticated USING (public.is_admin());

-- --- patient_advocate_verifications ---
DROP POLICY IF EXISTS "Admins can manage advocate verifications" ON public.patient_advocate_verifications;
DROP POLICY IF EXISTS "Advocate verifications select policy" ON public.patient_advocate_verifications;
DROP POLICY IF EXISTS "Advocates can read their own verification" ON public.patient_advocate_verifications;
DROP POLICY IF EXISTS "Advocates can submit verification" ON public.patient_advocate_verifications;

CREATE POLICY "advocate_verifications_select" ON public.patient_advocate_verifications
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND lower(email) = lower((SELECT auth.jwt() ->> 'email')))
);

CREATE POLICY "advocate_verifications_insert" ON public.patient_advocate_verifications
FOR INSERT TO anon, authenticated
WITH CHECK (
  public.is_admin()
  OR (
    COALESCE(status, 'Pending') = 'Pending'
    AND ((SELECT auth.jwt() ->> 'email') IS NULL OR lower(email) = lower((SELECT auth.jwt() ->> 'email')))
  )
);

CREATE POLICY "advocate_verifications_update_admin" ON public.patient_advocate_verifications
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "advocate_verifications_delete_admin" ON public.patient_advocate_verifications
FOR DELETE TO authenticated USING (public.is_admin());

-- --- doctor_codes ---
DROP POLICY IF EXISTS "Doctors and admins view doctor codes" ON public.doctor_codes;
DROP POLICY IF EXISTS "Doctors can insert own code" ON public.doctor_codes;
DROP POLICY IF EXISTS "Users can manage their own codes" ON public.doctor_codes;

CREATE POLICY "doctor_codes_select" ON public.doctor_codes
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND lower(doctor_email) = lower((SELECT auth.jwt() ->> 'email')))
);
CREATE POLICY "doctor_codes_insert" ON public.doctor_codes
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR lower(doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);
CREATE POLICY "doctor_codes_update" ON public.doctor_codes
FOR UPDATE TO authenticated
USING (public.is_admin() OR lower(doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')))
WITH CHECK (public.is_admin() OR lower(doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')));
CREATE POLICY "doctor_codes_delete" ON public.doctor_codes
FOR DELETE TO authenticated
USING (public.is_admin() OR lower(doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')));

-- --- patient_advocate_codes ---
DROP POLICY IF EXISTS "Advocates and admins view advocate codes" ON public.patient_advocate_codes;
DROP POLICY IF EXISTS "Advocates can insert own code" ON public.patient_advocate_codes;
DROP POLICY IF EXISTS "Advocates can manage their own codes" ON public.patient_advocate_codes;

CREATE POLICY "advocate_codes_select" ON public.patient_advocate_codes
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND lower(advocate_email) = lower((SELECT auth.jwt() ->> 'email')))
);
CREATE POLICY "advocate_codes_insert" ON public.patient_advocate_codes
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR lower(advocate_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);
CREATE POLICY "advocate_codes_update" ON public.patient_advocate_codes
FOR UPDATE TO authenticated
USING (public.is_admin() OR lower(advocate_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')))
WITH CHECK (public.is_admin() OR lower(advocate_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')));
CREATE POLICY "advocate_codes_delete" ON public.patient_advocate_codes
FOR DELETE TO authenticated
USING (public.is_admin() OR lower(advocate_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')));

-- --- event_registrations ---
DROP POLICY IF EXISTS "Admins can view event registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Public can register for events" ON public.event_registrations;
CREATE POLICY "event_registrations_select_admin" ON public.event_registrations
FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "event_registrations_insert_public" ON public.event_registrations
FOR INSERT TO anon, authenticated WITH CHECK (consent IS TRUE);
CREATE POLICY "event_registrations_update_admin" ON public.event_registrations
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "event_registrations_delete_admin" ON public.event_registrations
FOR DELETE TO authenticated USING (public.is_admin());

-- --- medical_documents ---
DROP POLICY IF EXISTS "Involved parties can view medical docs" ON public.medical_documents;
DROP POLICY IF EXISTS "Patients and doctors can insert medical docs" ON public.medical_documents;
CREATE POLICY "medical_documents_select" ON public.medical_documents
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR lower(patient_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    WHERE lower(pdc.patient_email) = lower(medical_documents.patient_email)
      AND lower(pdc.doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
      AND pdc.status = 'Approved'
  )
);
CREATE POLICY "medical_documents_insert" ON public.medical_documents
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR lower(patient_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    WHERE lower(pdc.patient_email) = lower(medical_documents.patient_email)
      AND lower(pdc.doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
      AND pdc.status = 'Approved'
  )
);

-- --- membership_applications ---
DROP POLICY IF EXISTS "Admins can manage membership applications" ON public.membership_applications;
DROP POLICY IF EXISTS "Anyone can submit membership applications" ON public.membership_applications;
CREATE POLICY "membership_apps_select_admin" ON public.membership_applications
FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "membership_apps_insert_public" ON public.membership_applications
FOR INSERT TO anon, authenticated WITH CHECK (consent IS TRUE);
CREATE POLICY "membership_apps_update_admin" ON public.membership_applications
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "membership_apps_delete_admin" ON public.membership_applications
FOR DELETE TO authenticated USING (public.is_admin());

-- --- news_items ---
DROP POLICY IF EXISTS "Admins can manage news" ON public.news_items;
DROP POLICY IF EXISTS "Admins can manage news items" ON public.news_items;
DROP POLICY IF EXISTS "Anyone can read active news" ON public.news_items;
DROP POLICY IF EXISTS "Public can view news items" ON public.news_items;
CREATE POLICY "news_items_select" ON public.news_items
FOR SELECT TO anon, authenticated
USING (lower(status) = 'published' OR public.is_admin());
CREATE POLICY "news_items_insert_admin" ON public.news_items
FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "news_items_update_admin" ON public.news_items
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "news_items_delete_admin" ON public.news_items
FOR DELETE TO authenticated USING (public.is_admin());

-- --- notifications ---
DROP POLICY IF EXISTS "Admins can create notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "notifications_select" ON public.notifications
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR lower(recipient_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);
CREATE POLICY "notifications_insert_admin" ON public.notifications
FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "notifications_update" ON public.notifications
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR lower(recipient_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
)
WITH CHECK (
  public.is_admin()
  OR lower(recipient_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);

-- --- patient_advocate_connections ---
DROP POLICY IF EXISTS "Involved parties can insert advocate connections" ON public.patient_advocate_connections;
DROP POLICY IF EXISTS "Involved parties can view advocate connections" ON public.patient_advocate_connections;
DROP POLICY IF EXISTS "Advocates and patients update connections" ON public.patient_advocate_connections;

CREATE POLICY "patient_advocate_conn_select" ON public.patient_advocate_connections
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR lower(patient_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR lower(advocate_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);
CREATE POLICY "patient_advocate_conn_insert" ON public.patient_advocate_connections
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND COALESCE(status, 'Pending') = 'Pending'
    AND lower(patient_email) = lower((SELECT auth.jwt() ->> 'email'))
    AND EXISTS (
      SELECT 1 FROM public.patient_advocate_verifications pav
      WHERE lower(pav.email) = lower(patient_advocate_connections.advocate_email)
        AND pav.status = 'Approved'
    )
  )
);
CREATE POLICY "patient_advocate_conn_update" ON public.patient_advocate_connections
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND (
      (lower(advocate_email) = lower((SELECT auth.jwt() ->> 'email')) AND status = 'Pending')
      OR lower(patient_email) = lower((SELECT auth.jwt() ->> 'email'))
    )
  )
)
WITH CHECK (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND (
      (lower(advocate_email) = lower((SELECT auth.jwt() ->> 'email')) AND status IN ('Accepted', 'Rejected'))
      OR (lower(patient_email) = lower((SELECT auth.jwt() ->> 'email')) AND status IN ('Disconnected', 'Rejected'))
    )
  )
);

-- --- patient_bookmarks ---
DROP POLICY IF EXISTS "Users can manage own bookmarks" ON public.patient_bookmarks;
CREATE POLICY "patient_bookmarks_all" ON public.patient_bookmarks
FOR ALL TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.uid()) IS NOT NULL AND (SELECT auth.uid()) = user_id)
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND user_email IS NOT NULL AND lower(user_email) = lower((SELECT auth.jwt() ->> 'email')))
)
WITH CHECK (
  public.is_admin()
  OR ((SELECT auth.uid()) IS NOT NULL AND (SELECT auth.uid()) = user_id)
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND user_email IS NOT NULL AND lower(user_email) = lower((SELECT auth.jwt() ->> 'email')))
);

-- --- patient_consents ---
DROP POLICY IF EXISTS "Doctors can request consent" ON public.patient_consents;
DROP POLICY IF EXISTS "Involved parties can view consents" ON public.patient_consents;
DROP POLICY IF EXISTS "Patients update consent status" ON public.patient_consents;
CREATE POLICY "patient_consents_select" ON public.patient_consents
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR lower(patient_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR lower(doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);
CREATE POLICY "patient_consents_insert" ON public.patient_consents
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND lower(doctor_email) = lower((SELECT auth.jwt() ->> 'email'))
    AND consent_status = 'pending'
    AND EXISTS (
      SELECT 1 FROM public.patient_doctor_connections pdc
      WHERE lower(pdc.doctor_email) = lower(patient_consents.doctor_email)
        AND lower(pdc.patient_email) = lower(patient_consents.patient_email)
        AND pdc.status = 'Approved'
    )
  )
);
CREATE POLICY "patient_consents_update" ON public.patient_consents
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND lower(patient_email) = lower((SELECT auth.jwt() ->> 'email')))
)
WITH CHECK (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND lower(patient_email) = lower((SELECT auth.jwt() ->> 'email'))
    AND consent_status IN ('approved', 'declined')
  )
);

-- --- patient_doctor_connections ---
DROP POLICY IF EXISTS "Involved parties can view doctor connections" ON public.patient_doctor_connections;
DROP POLICY IF EXISTS "Patients can insert doctor connections" ON public.patient_doctor_connections;
DROP POLICY IF EXISTS "Doctors and patients update connections" ON public.patient_doctor_connections;
CREATE POLICY "patient_doctor_conn_select" ON public.patient_doctor_connections
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND (
      lower(patient_email) = lower((SELECT auth.jwt() ->> 'email'))
      OR lower(doctor_email) = lower((SELECT auth.jwt() ->> 'email'))
    )
  )
);
CREATE POLICY "patient_doctor_conn_insert" ON public.patient_doctor_connections
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND status = 'Pending'
    AND lower(patient_email) = lower((SELECT auth.jwt() ->> 'email'))
    AND EXISTS (
      SELECT 1 FROM public.doctor_verifications dv
      WHERE lower(dv.email) = lower(patient_doctor_connections.doctor_email)
        AND dv.status = 'Approved'
    )
  )
);
CREATE POLICY "patient_doctor_conn_update" ON public.patient_doctor_connections
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND (
      (lower(doctor_email) = lower((SELECT auth.jwt() ->> 'email')) AND status IN ('Pending', 'Approved'))
      OR (lower(patient_email) = lower((SELECT auth.jwt() ->> 'email')) AND status IN ('Pending', 'Approved'))
    )
  )
)
WITH CHECK (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND (
      (
        lower(doctor_email) = lower((SELECT auth.jwt() ->> 'email'))
        AND EXISTS (
          SELECT 1 FROM public.doctor_verifications dv
          WHERE lower(dv.email) = lower((SELECT auth.jwt() ->> 'email'))
            AND dv.status = 'Approved'
        )
        AND status IN ('Approved', 'Rejected', 'Disconnected')
      )
      OR (
        lower(patient_email) = lower((SELECT auth.jwt() ->> 'email'))
        AND status = 'Disconnected'
      )
    )
  )
);

-- --- patient_profiles ---
DROP POLICY IF EXISTS "Advocates can view connected patient profiles" ON public.patient_profiles;
DROP POLICY IF EXISTS "Connected doctors can view patient profiles" ON public.patient_profiles;
DROP POLICY IF EXISTS "Patients can manage own profile" ON public.patient_profiles;
DROP POLICY IF EXISTS "Users can manage their own profile" ON public.patient_profiles;
CREATE POLICY "patient_profiles_select" ON public.patient_profiles
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.uid()) IS NOT NULL AND (SELECT auth.uid()) = user_id)
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND email IS NOT NULL AND lower(email) = lower((SELECT auth.jwt() ->> 'email')))
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.patient_doctor_connections pdc
      JOIN public.doctor_verifications dv ON lower(dv.email) = lower(pdc.doctor_email)
      WHERE lower(pdc.patient_email) = lower(patient_profiles.email)
        AND lower(pdc.doctor_email) = lower((SELECT auth.jwt() ->> 'email'))
        AND pdc.status = 'Approved' AND dv.status = 'Approved'
    )
  )
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.patient_advocate_connections pac
      JOIN public.patient_advocate_verifications pav ON lower(pav.email) = lower(pac.advocate_email)
      WHERE lower(pac.patient_email) = lower(patient_profiles.email)
        AND lower(pac.advocate_email) = lower((SELECT auth.jwt() ->> 'email'))
        AND pac.status IN ('Approved', 'Accepted') AND pav.status = 'Approved'
    )
  )
);
CREATE POLICY "patient_profiles_insert" ON public.patient_profiles
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR ((SELECT auth.uid()) IS NOT NULL AND (SELECT auth.uid()) = user_id)
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND email IS NOT NULL AND lower(email) = lower((SELECT auth.jwt() ->> 'email')))
);
CREATE POLICY "patient_profiles_update" ON public.patient_profiles
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.uid()) IS NOT NULL AND (SELECT auth.uid()) = user_id)
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND email IS NOT NULL AND lower(email) = lower((SELECT auth.jwt() ->> 'email')))
)
WITH CHECK (
  public.is_admin()
  OR ((SELECT auth.uid()) IS NOT NULL AND (SELECT auth.uid()) = user_id)
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND email IS NOT NULL AND lower(email) = lower((SELECT auth.jwt() ->> 'email')))
);
CREATE POLICY "patient_profiles_delete_admin" ON public.patient_profiles
FOR DELETE TO authenticated USING (public.is_admin());

-- --- patient_registrations ---
DROP POLICY IF EXISTS "Admins can read patient registrations" ON public.patient_registrations;
DROP POLICY IF EXISTS "Advocates can view connected patient registrations" ON public.patient_registrations;
DROP POLICY IF EXISTS "Anyone can submit patient registration" ON public.patient_registrations;
DROP POLICY IF EXISTS "Doctors can read their patients" ON public.patient_registrations;
DROP POLICY IF EXISTS "Doctors can view connected patient registrations" ON public.patient_registrations;
DROP POLICY IF EXISTS "Users can update own registration" ON public.patient_registrations;
DROP POLICY IF EXISTS "Users can view own registration" ON public.patient_registrations;

CREATE POLICY "patient_registrations_select" ON public.patient_registrations
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.uid()) IS NOT NULL AND (SELECT auth.uid()) = user_id)
  OR (email IS NOT NULL AND lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')))
  OR lower(treating_doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR EXISTS (
    SELECT 1 FROM public.patient_doctor_connections pdc
    WHERE lower(pdc.patient_email) = lower(patient_registrations.email)
      AND lower(pdc.doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
      AND pdc.status = 'Approved'
  )
  OR EXISTS (
    SELECT 1 FROM public.patient_advocate_connections pac
    WHERE lower(pac.patient_email) = lower(patient_registrations.email)
      AND lower(pac.advocate_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
      AND pac.status IN ('Accepted', 'Approved')
  )
);
CREATE POLICY "patient_registrations_insert_public" ON public.patient_registrations
FOR INSERT TO anon, authenticated WITH CHECK (consent IS TRUE);
CREATE POLICY "patient_registrations_update" ON public.patient_registrations
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR (SELECT auth.uid()) = user_id
  OR lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
)
WITH CHECK (
  public.is_admin()
  OR (SELECT auth.uid()) = user_id
  OR lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);

-- --- pharma_drugs ---
DROP POLICY IF EXISTS "Approved doctors can view drugs in accepted collaborations" ON public.pharma_drugs;
DROP POLICY IF EXISTS "Pharma and CRO can view drugs" ON public.pharma_drugs;
DROP POLICY IF EXISTS "Pharma can insert their own drugs" ON public.pharma_drugs;
DROP POLICY IF EXISTS "Pharma can manage own drugs" ON public.pharma_drugs;
DROP POLICY IF EXISTS "Pharma can read their own drugs" ON public.pharma_drugs;

CREATE POLICY "pharma_drugs_select" ON public.pharma_drugs
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.jwt() ->> 'email') IS NOT NULL AND lower(pharma_email) = lower((SELECT auth.jwt() ->> 'email')))
  OR (
    status = 'Approved for Research'
    AND EXISTS (
      SELECT 1 FROM public.cro_verifications cv
      WHERE lower(cv.email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
        AND cv.status = 'Approved'
    )
  )
  OR EXISTS (
    SELECT 1 FROM public.cro_pharma_collaborations c
    WHERE c.drug_id = pharma_drugs.id
      AND c.status = 'Accepted'
      AND EXISTS (
        SELECT 1 FROM public.doctor_verifications dv
        WHERE lower(dv.email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
          AND dv.status = 'Approved'
      )
  )
);
CREATE POLICY "pharma_drugs_insert" ON public.pharma_drugs
FOR INSERT TO authenticated
WITH CHECK (public.is_admin() OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')));
CREATE POLICY "pharma_drugs_update" ON public.pharma_drugs
FOR UPDATE TO authenticated
USING (public.is_admin() OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')))
WITH CHECK (public.is_admin() OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')));
CREATE POLICY "pharma_drugs_delete" ON public.pharma_drugs
FOR DELETE TO authenticated
USING (public.is_admin() OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')));

-- --- resources ---
DROP POLICY IF EXISTS "Admins can manage resources" ON public.resources;
DROP POLICY IF EXISTS "Anyone can read resources" ON public.resources;
DROP POLICY IF EXISTS "Public can view resources" ON public.resources;
CREATE POLICY "resources_select_public" ON public.resources
FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "resources_insert_admin" ON public.resources
FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "resources_update_admin" ON public.resources
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "resources_delete_admin" ON public.resources
FOR DELETE TO authenticated USING (public.is_admin());

-- --- stakeholder_trial_proposals ---
DROP POLICY IF EXISTS "Admins can manage stakeholder proposals" ON public.stakeholder_trial_proposals;
DROP POLICY IF EXISTS "Admins manage trial proposals" ON public.stakeholder_trial_proposals;
DROP POLICY IF EXISTS "Anyone can submit stakeholder proposals" ON public.stakeholder_trial_proposals;
DROP POLICY IF EXISTS "Proposers and Admins view proposals" ON public.stakeholder_trial_proposals;
CREATE POLICY "stakeholder_trial_proposals_select" ON public.stakeholder_trial_proposals
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND (
      (email IS NOT NULL AND lower(email) = lower((SELECT auth.jwt() ->> 'email')))
      OR (proposer_email IS NOT NULL AND lower(proposer_email) = lower((SELECT auth.jwt() ->> 'email')))
    )
  )
);
CREATE POLICY "stakeholder_trial_proposals_insert_public" ON public.stakeholder_trial_proposals
FOR INSERT TO anon, authenticated WITH CHECK (consent IS TRUE);
CREATE POLICY "stakeholder_trial_proposals_update_admin" ON public.stakeholder_trial_proposals
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "stakeholder_trial_proposals_delete_admin" ON public.stakeholder_trial_proposals
FOR DELETE TO authenticated USING (public.is_admin());

-- --- stakeholder_verification_requests ---
DROP POLICY IF EXISTS "Admins can manage stakeholder verification requests" ON public.stakeholder_verification_requests;
DROP POLICY IF EXISTS "Anyone can submit stakeholder verification requests" ON public.stakeholder_verification_requests;
DROP POLICY IF EXISTS "Users can read their own stakeholder verification request" ON public.stakeholder_verification_requests;
CREATE POLICY "stakeholder_verif_req_select" ON public.stakeholder_verification_requests
FOR SELECT TO authenticated
USING (public.is_admin() OR lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')));
CREATE POLICY "stakeholder_verif_req_insert_public" ON public.stakeholder_verification_requests
FOR INSERT TO anon, authenticated WITH CHECK (consent IS TRUE);
CREATE POLICY "stakeholder_verif_req_update_admin" ON public.stakeholder_verification_requests
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "stakeholder_verif_req_delete_admin" ON public.stakeholder_verification_requests
FOR DELETE TO authenticated USING (public.is_admin());

-- --- treatment_logs ---
DROP POLICY IF EXISTS "Doctors can insert treatment logs" ON public.treatment_logs;
DROP POLICY IF EXISTS "Involved parties can view treatment logs" ON public.treatment_logs;
CREATE POLICY "treatment_logs_select" ON public.treatment_logs
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR lower(patient_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR lower(doctor_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
);
CREATE POLICY "treatment_logs_insert" ON public.treatment_logs
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND lower(doctor_email) = lower((SELECT auth.jwt() ->> 'email'))
    AND EXISTS (
      SELECT 1 FROM public.doctor_verifications dv
      WHERE lower(dv.email) = lower((SELECT auth.jwt() ->> 'email')) AND dv.status = 'Approved'
    )
    AND EXISTS (
      SELECT 1 FROM public.patient_doctor_connections pdc
      WHERE lower(pdc.doctor_email) = lower((SELECT auth.jwt() ->> 'email'))
        AND lower(pdc.patient_email) = lower(treatment_logs.patient_email)
        AND pdc.status = 'Approved'
    )
  )
);

-- --- trial_applications ---
DROP POLICY IF EXISTS "Admins and owners can read trial applications" ON public.trial_applications;
DROP POLICY IF EXISTS "Admins full update on applications" ON public.trial_applications;
DROP POLICY IF EXISTS "Approved doctors can submit applications" ON public.trial_applications;
DROP POLICY IF EXISTS "Doctors can update their submitted applications" ON public.trial_applications;
DROP POLICY IF EXISTS "Involved doctors and patients view applications" ON public.trial_applications;
DROP POLICY IF EXISTS "Pharma can update assigned applications" ON public.trial_applications;

CREATE POLICY "trial_applications_select" ON public.trial_applications
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR ((SELECT auth.uid()) IS NOT NULL AND (SELECT auth.uid()) = user_id)
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND (
      lower(COALESCE(patient_email, '')) = lower((SELECT auth.jwt() ->> 'email'))
      OR lower(COALESCE(applicant_email, '')) = lower((SELECT auth.jwt() ->> 'email'))
      OR lower(COALESCE(doctor_contact, '')) = lower((SELECT auth.jwt() ->> 'email'))
    )
  )
);

CREATE POLICY "trial_applications_insert" ON public.trial_applications
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND lower(doctor_contact) = lower((SELECT auth.jwt() ->> 'email'))
    AND EXISTS (
      SELECT 1 FROM public.doctor_verifications dv
      WHERE lower(dv.email) = lower((SELECT auth.jwt() ->> 'email')) AND dv.status = 'Approved'
    )
    AND EXISTS (
      SELECT 1 FROM public.patient_doctor_connections pdc
      WHERE lower(pdc.doctor_email) = lower((SELECT auth.jwt() ->> 'email'))
        AND lower(pdc.patient_email) = lower(trial_applications.patient_email)
        AND pdc.status = 'Approved'
    )
    AND (
      COALESCE(trial_applications.pharma_email, '') = ''
      OR NOT EXISTS (
        SELECT 1 FROM public.trials t
        WHERE t.id = trial_applications.trial_id
          AND COALESCE(t.proposer_email, '') <> ''
          AND lower(t.proposer_email) <> lower(trial_applications.pharma_email)
      )
    )
  )
);

CREATE POLICY "trial_applications_update" ON public.trial_applications
FOR UPDATE TO authenticated
USING (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND lower(COALESCE(pharma_email, assigned_pharma_email, '')) = lower((SELECT auth.jwt() ->> 'email'))
    AND status = 'Pending Pharma Acceptance'
  )
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND lower(COALESCE(doctor_contact, applicant_email, '')) = lower((SELECT auth.jwt() ->> 'email'))
    AND status IN ('Pending Admin Approval', 'Pending Pharma Acceptance')
  )
)
WITH CHECK (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND lower(COALESCE(pharma_email, assigned_pharma_email, '')) = lower((SELECT auth.jwt() ->> 'email'))
    AND status IN ('Accepted', 'Rejected by Pharma')
  )
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND lower(COALESCE(doctor_contact, applicant_email, '')) = lower((SELECT auth.jwt() ->> 'email'))
    AND status = 'Withdrawn'
  )
);

CREATE POLICY "trial_applications_delete_admin" ON public.trial_applications
FOR DELETE TO authenticated USING (public.is_admin());

-- --- trial_cro_assignments ---
DROP POLICY IF EXISTS "Admin manages CRO assignments" ON public.trial_cro_assignments;
DROP POLICY IF EXISTS "Admins and Pharma manage CRO assignments" ON public.trial_cro_assignments;
DROP POLICY IF EXISTS "CRO reads own assignments" ON public.trial_cro_assignments;
DROP POLICY IF EXISTS "Participants view CRO assignments" ON public.trial_cro_assignments;
DROP POLICY IF EXISTS "Pharma creates accepted CRO assignments" ON public.trial_cro_assignments;
DROP POLICY IF EXISTS "Pharma reads own CRO assignments" ON public.trial_cro_assignments;

CREATE POLICY "trial_cro_assignments_select" ON public.trial_cro_assignments
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR cro_id IN (
    SELECT id FROM public.cro_verifications
    WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  )
);
CREATE POLICY "trial_cro_assignments_insert" ON public.trial_cro_assignments
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
    AND EXISTS (
      SELECT 1 FROM public.trials t
      WHERE t.id = trial_cro_assignments.trial_id
        AND lower(t.proposer_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
    )
    AND EXISTS (
      SELECT 1 FROM public.trial_cro_requests r
      WHERE r.trial_id = trial_cro_assignments.trial_id
        AND r.cro_id = trial_cro_assignments.cro_id
        AND r.pharma_email = trial_cro_assignments.pharma_email
        AND r.status = 'Accepted'
    )
  )
);
CREATE POLICY "trial_cro_assignments_update" ON public.trial_cro_assignments
FOR UPDATE TO authenticated
USING (public.is_admin() OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')))
WITH CHECK (public.is_admin() OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')));
CREATE POLICY "trial_cro_assignments_delete" ON public.trial_cro_assignments
FOR DELETE TO authenticated
USING (public.is_admin() OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')));

-- --- trial_cro_requests ---
DROP POLICY IF EXISTS "Admin manages CRO recruitment" ON public.trial_cro_requests;
DROP POLICY IF EXISTS "CRO insert recruitment requests" ON public.trial_cro_requests;
DROP POLICY IF EXISTS "Participants update CRO requests" ON public.trial_cro_requests;
DROP POLICY IF EXISTS "Participants view CRO requests" ON public.trial_cro_requests;
DROP POLICY IF EXISTS "Pharma manages own CRO recruitment" ON public.trial_cro_requests;
DROP POLICY IF EXISTS "Verified CROs can request recruitment" ON public.trial_cro_requests;
DROP POLICY IF EXISTS "Verified CROs manage recruitment requests" ON public.trial_cro_requests;

CREATE POLICY "trial_cro_requests_select" ON public.trial_cro_requests
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR cro_id IN (
    SELECT id FROM public.cro_verifications
    WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  )
);
CREATE POLICY "trial_cro_requests_insert" ON public.trial_cro_requests
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  OR cro_id IN (
    SELECT id FROM public.cro_verifications
    WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
      AND status = 'Approved'
  )
);
CREATE POLICY "trial_cro_requests_update" ON public.trial_cro_requests
FOR UPDATE TO authenticated
USING (public.is_admin() OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')))
WITH CHECK (public.is_admin() OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')));
CREATE POLICY "trial_cro_requests_delete" ON public.trial_cro_requests
FOR DELETE TO authenticated
USING (public.is_admin() OR lower(pharma_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), '')));

-- --- trial_inquiries ---
DROP POLICY IF EXISTS "Admins can view trial inquiries" ON public.trial_inquiries;
DROP POLICY IF EXISTS "Public can submit trial inquiries" ON public.trial_inquiries;
CREATE POLICY "trial_inquiries_select_admin" ON public.trial_inquiries
FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "trial_inquiries_insert_public" ON public.trial_inquiries
FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "trial_inquiries_update_admin" ON public.trial_inquiries
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "trial_inquiries_delete_admin" ON public.trial_inquiries
FOR DELETE TO authenticated USING (public.is_admin());

-- --- trial_investigators ---
DROP POLICY IF EXISTS "Admin manages trial investigators" ON public.trial_investigators;
DROP POLICY IF EXISTS "CRO reads recruitment investigator records" ON public.trial_investigators;
DROP POLICY IF EXISTS "Doctors insert own trial investigators" ON public.trial_investigators;
DROP POLICY IF EXISTS "Doctors read own trial investigators" ON public.trial_investigators;
DROP POLICY IF EXISTS "Pharma reads recruitment investigator records" ON public.trial_investigators;

CREATE POLICY "trial_investigators_select" ON public.trial_investigators
FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR cro_id IN (
    SELECT id FROM public.cro_verifications
    WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  )
  OR doctor_id IN (
    SELECT id FROM public.doctor_verifications
    WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  )
  OR EXISTS (
    SELECT 1 FROM public.trials t
    WHERE t.id = trial_investigators.trial_id
      AND lower(t.proposer_email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  )
);
CREATE POLICY "trial_investigators_insert" ON public.trial_investigators
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    doctor_id IN (
      SELECT id FROM public.doctor_verifications
      WHERE lower(email) = lower(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
        AND status = 'Approved'
    )
    AND EXISTS (
      SELECT 1 FROM public.cro_doctor_invitations i
      WHERE i.trial_id = trial_investigators.trial_id
        AND i.doctor_id = trial_investigators.doctor_id
        AND i.cro_id = trial_investigators.cro_id
        AND i.status = 'Accepted'
    )
  )
);
CREATE POLICY "trial_investigators_update_admin" ON public.trial_investigators
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "trial_investigators_delete_admin" ON public.trial_investigators
FOR DELETE TO authenticated USING (public.is_admin());

-- --- trials ---
DROP POLICY IF EXISTS "Admins can manage trials" ON public.trials;
DROP POLICY IF EXISTS "Pharma can propose trials" ON public.trials;
DROP POLICY IF EXISTS "Public can view active trials" ON public.trials;

CREATE POLICY "trials_select" ON public.trials
FOR SELECT TO anon, authenticated
USING (
  (COALESCE(approval_status, 'Approved') = 'Approved' AND COALESCE(is_published, true) = true)
  OR public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND proposer_email IS NOT NULL
    AND lower(proposer_email) = lower((SELECT auth.jwt() ->> 'email'))
  )
);
CREATE POLICY "trials_insert" ON public.trials
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin()
  OR (
    (SELECT auth.jwt() ->> 'email') IS NOT NULL
    AND proposer_email IS NOT NULL
    AND lower(proposer_email) = lower((SELECT auth.jwt() ->> 'email'))
    AND approval_status = 'Pending'
  )
);
CREATE POLICY "trials_update_admin" ON public.trials
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "trials_delete_admin" ON public.trials
FOR DELETE TO authenticated USING (public.is_admin());
