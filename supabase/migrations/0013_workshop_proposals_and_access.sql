-- 0013_workshop_proposals_and_access.sql
-- Adds Doctor-on-behalf-of-Hospital workshop proposal workflow, private meeting links,
-- role-restricted registration (Doctor / Patient / Patient Advocate), Admin approval
-- with automatic notifications to eligible members, and Admin-gated attendee list access.

BEGIN;

-- 1. Extend public.consortium_events with proposal, host, audience, capacity & access fields
ALTER TABLE public.consortium_events
  ALTER COLUMN image_url SET DEFAULT '';

ALTER TABLE public.consortium_events
  ADD COLUMN IF NOT EXISTS hospital_name text,
  ADD COLUMN IF NOT EXISTS host_speaker text,
  ADD COLUMN IF NOT EXISTS proposed_by_email text,
  ADD COLUMN IF NOT EXISTS proposed_by_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS duration_minutes integer NOT NULL DEFAULT 60,
  ADD COLUMN IF NOT EXISTS max_participants integer,
  ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'Online',
  ADD COLUMN IF NOT EXISTS venue text,
  ADD COLUMN IF NOT EXISTS allowed_roles text[] NOT NULL DEFAULT ARRAY['Doctor', 'Patient', 'Patient Advocate']::text[],
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS attendee_list_access text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS attendee_list_request_note text,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS approved_by_email text;

ALTER TABLE public.consortium_events
  DROP CONSTRAINT IF EXISTS consortium_events_status_check,
  ADD CONSTRAINT consortium_events_status_check
    CHECK (status IN ('draft', 'pending', 'published', 'rejected', 'completed'));

ALTER TABLE public.consortium_events
  DROP CONSTRAINT IF EXISTS consortium_events_duration_check,
  ADD CONSTRAINT consortium_events_duration_check
    CHECK (duration_minutes BETWEEN 15 AND 480);

ALTER TABLE public.consortium_events
  DROP CONSTRAINT IF EXISTS consortium_events_capacity_check,
  ADD CONSTRAINT consortium_events_capacity_check
    CHECK (max_participants IS NULL OR max_participants > 0);

ALTER TABLE public.consortium_events
  DROP CONSTRAINT IF EXISTS consortium_events_mode_check,
  ADD CONSTRAINT consortium_events_mode_check
    CHECK (mode IN ('Online', 'In-person', 'Hybrid'));

ALTER TABLE public.consortium_events
  DROP CONSTRAINT IF EXISTS consortium_events_allowed_roles_check,
  ADD CONSTRAINT consortium_events_allowed_roles_check
    CHECK (
      cardinality(allowed_roles) > 0
      AND allowed_roles <@ ARRAY['Doctor', 'Patient', 'Patient Advocate']::text[]
    );

ALTER TABLE public.consortium_events
  DROP CONSTRAINT IF EXISTS consortium_events_list_access_check,
  ADD CONSTRAINT consortium_events_list_access_check
    CHECK (attendee_list_access IN ('none', 'requested', 'granted', 'denied'));

CREATE INDEX IF NOT EXISTS consortium_events_status_date_idx
  ON public.consortium_events (status, event_date);

CREATE INDEX IF NOT EXISTS consortium_events_proposed_by_user_idx
  ON public.consortium_events (proposed_by_user_id)
  WHERE proposed_by_user_id IS NOT NULL;

-- 2. Private meeting link & host notes table (never exposed to public/non-host SELECT)
CREATE TABLE IF NOT EXISTS public.workshop_private_details (
  event_id uuid PRIMARY KEY REFERENCES public.consortium_events(id) ON DELETE CASCADE,
  meeting_link text,
  host_notes text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.workshop_private_details ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS workshop_private_details_select ON public.workshop_private_details;
CREATE POLICY workshop_private_details_select
  ON public.workshop_private_details
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.consortium_events ce
      WHERE ce.id = workshop_private_details.event_id
        AND (
          ce.proposed_by_user_id = (SELECT auth.uid())
          OR LOWER(COALESCE(ce.proposed_by_email, '')) = LOWER(COALESCE(((SELECT auth.jwt()) ->> 'email'::text), ''))
        )
    )
  );

DROP POLICY IF EXISTS workshop_private_details_insert ON public.workshop_private_details;
CREATE POLICY workshop_private_details_insert
  ON public.workshop_private_details
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.consortium_events ce
      WHERE ce.id = workshop_private_details.event_id
        AND ce.status = 'pending'
        AND ce.proposed_by_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS workshop_private_details_update ON public.workshop_private_details;
CREATE POLICY workshop_private_details_update
  ON public.workshop_private_details
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.consortium_events ce
      WHERE ce.id = workshop_private_details.event_id
        AND ce.proposed_by_user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.consortium_events ce
      WHERE ce.id = workshop_private_details.event_id
        AND ce.proposed_by_user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS workshop_private_details_delete ON public.workshop_private_details;
CREATE POLICY workshop_private_details_delete
  ON public.workshop_private_details
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 3. Extend public.event_registrations with FK, user_id & verified member role
ALTER TABLE public.event_registrations
  ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES public.consortium_events(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS participant_role text;

ALTER TABLE public.event_registrations
  DROP CONSTRAINT IF EXISTS event_registrations_role_check,
  ADD CONSTRAINT event_registrations_role_check
    CHECK (participant_role IS NULL OR participant_role IN ('Doctor', 'Patient', 'Patient Advocate'));

CREATE UNIQUE INDEX IF NOT EXISTS event_registrations_event_user_uidx
  ON public.event_registrations (event_id, user_id)
  WHERE event_id IS NOT NULL AND user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS event_registrations_event_id_idx
  ON public.event_registrations (event_id)
  WHERE event_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS event_registrations_user_id_idx
  ON public.event_registrations (user_id)
  WHERE user_id IS NOT NULL;

-- Backfill event_id on any legacy title-matched rows (safe no-op if empty)
UPDATE public.event_registrations er
SET event_id = ce.id
FROM public.consortium_events ce
WHERE er.event_id IS NULL
  AND LOWER(TRIM(er.event)) = LOWER(TRIM(ce.title));

-- 4. Trusted server-side role helpers (NEVER read editable user_metadata)
CREATE OR REPLACE FUNCTION public.is_verified_doctor()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.doctor_verifications dv
    WHERE LOWER(dv.email) = LOWER(COALESCE((auth.jwt() ->> 'email'::text), ''))
      AND dv.status = 'Approved'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_member_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN NULL
    WHEN EXISTS (
      SELECT 1 FROM public.doctor_verifications dv
      WHERE LOWER(dv.email) = LOWER(COALESCE((auth.jwt() ->> 'email'::text), ''))
        AND dv.status = 'Approved'
    ) THEN 'Doctor'
    WHEN EXISTS (
      SELECT 1 FROM public.patient_advocate_verifications pav
      WHERE LOWER(pav.email) = LOWER(COALESCE((auth.jwt() ->> 'email'::text), ''))
        AND pav.status = 'Approved'
    ) THEN 'Patient Advocate'
    WHEN EXISTS (
      SELECT 1 FROM public.patient_profiles pp
      WHERE pp.user_id = auth.uid()
         OR LOWER(COALESCE(pp.email, '')) = LOWER(COALESCE((auth.jwt() ->> 'email'::text), ''))
    ) OR EXISTS (
      SELECT 1 FROM public.patient_registrations pr
      WHERE pr.user_id = auth.uid()
         OR LOWER(COALESCE(pr.email, '')) = LOWER(COALESCE((auth.jwt() ->> 'email'::text), ''))
    ) THEN 'Patient'
    ELSE NULL
  END;
$$;

REVOKE ALL ON FUNCTION public.is_verified_doctor() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_verified_doctor() TO authenticated;

REVOKE ALL ON FUNCTION public.current_member_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_member_role() TO authenticated;

-- 5. Tighten RLS policies on consortium_events & event_registrations
DROP POLICY IF EXISTS consortium_events_select ON public.consortium_events;
CREATE POLICY consortium_events_select
  ON public.consortium_events
  FOR SELECT
  TO anon, authenticated
  USING (
    status IN ('published', 'completed')
    OR public.is_admin()
    OR (
      (SELECT auth.uid()) IS NOT NULL
      AND (
        proposed_by_user_id = (SELECT auth.uid())
        OR LOWER(COALESCE(proposed_by_email, '')) = LOWER(COALESCE(((SELECT auth.jwt()) ->> 'email'::text), ''))
      )
    )
  );

DROP POLICY IF EXISTS consortium_events_insert_admin ON public.consortium_events;
CREATE POLICY consortium_events_insert
  ON public.consortium_events
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      public.is_verified_doctor()
      AND status = 'pending'
      AND attendee_list_access = 'none'
      AND proposed_by_user_id = (SELECT auth.uid())
      AND LOWER(COALESCE(proposed_by_email, '')) = LOWER(COALESCE(((SELECT auth.jwt()) ->> 'email'::text), ''))
    )
  );

DROP POLICY IF EXISTS event_registrations_insert_public ON public.event_registrations;
DROP POLICY IF EXISTS event_registrations_insert_admin ON public.event_registrations;
CREATE POLICY event_registrations_insert_admin
  ON public.event_registrations
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- 6. RPC: Aggregate registration counts (zero PII, safe for public seats-left & doctor host count)
CREATE OR REPLACE FUNCTION public.get_workshop_registration_counts()
RETURNS TABLE (event_id uuid, registered_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT ce.id AS event_id, COUNT(er.id)::bigint AS registered_count
  FROM public.consortium_events ce
  LEFT JOIN public.event_registrations er ON er.event_id = ce.id
  WHERE ce.status IN ('published', 'completed')
     OR public.is_admin()
     OR (
       auth.uid() IS NOT NULL
       AND (
         ce.proposed_by_user_id = auth.uid()
         OR LOWER(COALESCE(ce.proposed_by_email, '')) = LOWER(COALESCE((auth.jwt() ->> 'email'::text), ''))
       )
     )
  GROUP BY ce.id;
$$;

REVOKE ALL ON FUNCTION public.get_workshop_registration_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_workshop_registration_counts() TO anon, authenticated;

-- 7. RPC: Current signed-in member's registered workshop IDs
CREATE OR REPLACE FUNCTION public.get_my_registered_event_ids()
RETURNS TABLE (event_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT DISTINCT er.event_id
  FROM public.event_registrations er
  WHERE auth.uid() IS NOT NULL
    AND er.event_id IS NOT NULL
    AND er.user_id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.get_my_registered_event_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_registered_event_ids() TO authenticated;

-- 8. RPC: Role-gated, capacity-checked, duplicate-safe workshop registration
CREATE OR REPLACE FUNCTION public.register_for_workshop(
  p_event_id uuid,
  p_name text,
  p_organization text,
  p_consent boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text := LOWER(COALESCE((auth.jwt() ->> 'email'::text), ''));
  v_role text;
  v_event public.consortium_events%ROWTYPE;
  v_count bigint;
  v_reg_id uuid;
BEGIN
  IF v_uid IS NULL OR v_email = '' THEN
    RAISE EXCEPTION 'Please sign in to register for a workshop.';
  END IF;

  IF p_consent IS NOT TRUE THEN
    RAISE EXCEPTION 'Consent is required to register for this workshop.';
  END IF;

  v_role := public.current_member_role();
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Only verified Doctors, registered Patients, and verified Patient Advocates can join workshops.';
  END IF;

  -- Lock event row to prevent overbooking races
  SELECT * INTO v_event
  FROM public.consortium_events
  WHERE id = p_event_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Workshop not found.';
  END IF;

  IF v_event.status <> 'published' THEN
    RAISE EXCEPTION 'This workshop is not open for registration.';
  END IF;

  IF v_event.event_date < (now() - interval '2 hours') THEN
    RAISE EXCEPTION 'Registration has closed because this session has already ended.';
  END IF;

  IF NOT (v_role = ANY(v_event.allowed_roles)) THEN
    RAISE EXCEPTION 'This workshop is restricted to: %.', array_to_string(v_event.allowed_roles, ', ');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.event_registrations
    WHERE event_id = p_event_id AND user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'You are already registered for this workshop.';
  END IF;

  IF v_event.max_participants IS NOT NULL THEN
    SELECT COUNT(*) INTO v_count
    FROM public.event_registrations
    WHERE event_id = p_event_id;

    IF v_count >= v_event.max_participants THEN
      RAISE EXCEPTION 'This workshop has reached its maximum participant capacity.';
    END IF;
  END IF;

  INSERT INTO public.event_registrations (
    event_id, user_id, participant_role, name, email, organization, event, consent
  ) VALUES (
    p_event_id,
    v_uid,
    v_role,
    COALESCE(NULLIF(TRIM(p_name), ''), SPLIT_PART(v_email, '@', 1)),
    v_email,
    NULLIF(TRIM(COALESCE(p_organization, '')), ''),
    v_event.title,
    true
  )
  RETURNING id INTO v_reg_id;

  -- Send confirmation notification to participant
  INSERT INTO public.notifications (recipient_email, type, title, message)
  VALUES (
    v_email,
    'workshop_registered',
    'Registered: ' || v_event.title,
    'You are registered for "' || v_event.title || '"'
      || COALESCE(' hosted by ' || NULLIF(v_event.hospital_name, ''), '')
      || ' on ' || to_char(v_event.event_date AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY, HH12:MI AM') || ' IST.'
      || ' Access links and session materials will be shared before the session.'
  );

  RETURN v_reg_id;
END;
$$;

REVOKE ALL ON FUNCTION public.register_for_workshop(uuid, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_for_workshop(uuid, text, text, boolean) TO authenticated;

-- 9. RPC: Proposing doctor requests access to attendee list
CREATE OR REPLACE FUNCTION public.request_workshop_attendee_list(
  p_event_id uuid,
  p_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text := LOWER(COALESCE((auth.jwt() ->> 'email'::text), ''));
  v_event public.consortium_events%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT ce.* INTO v_event
  FROM public.consortium_events ce
  WHERE ce.id = p_event_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Workshop not found.';
  END IF;

  IF NOT (
    v_event.proposed_by_user_id = v_uid
    OR LOWER(COALESCE(v_event.proposed_by_email, '')) = v_email
  ) THEN
    RAISE EXCEPTION 'Only the proposing host can request the attendee list.';
  END IF;

  IF v_event.attendee_list_access = 'granted' THEN
    RETURN;
  END IF;

  UPDATE public.consortium_events
  SET attendee_list_access = 'requested',
      attendee_list_request_note = NULLIF(TRIM(COALESCE(p_note, '')), ''),
      updated_at = now()
  WHERE id = p_event_id;
END;
$$;

REVOKE ALL ON FUNCTION public.request_workshop_attendee_list(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_workshop_attendee_list(uuid, text) TO authenticated;

-- 10. RPC: Admin approves/rejects/completes workshop & notifies eligible members
CREATE OR REPLACE FUNCTION public.admin_review_workshop(
  p_event_id uuid,
  p_decision text,
  p_reason text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_email text := LOWER(COALESCE((auth.jwt() ->> 'email'::text), ''));
  v_event public.consortium_events%ROWTYPE;
  v_notified integer := 0;
  v_date_label text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required.';
  END IF;

  IF p_decision NOT IN ('approve', 'reject', 'complete') THEN
    RAISE EXCEPTION 'Invalid decision. Must be approve, reject, or complete.';
  END IF;

  SELECT * INTO v_event
  FROM public.consortium_events
  WHERE id = p_event_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Workshop not found.';
  END IF;

  v_date_label := to_char(v_event.event_date AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY, HH12:MI AM') || ' IST';

  IF p_decision = 'approve' THEN
    UPDATE public.consortium_events
    SET status = 'published',
        rejection_reason = NULL,
        approved_at = now(),
        approved_by_email = v_admin_email,
        updated_at = now()
    WHERE id = p_event_id;

    -- Notify proposing doctor
    IF COALESCE(v_event.proposed_by_email, '') <> '' THEN
      INSERT INTO public.notifications (recipient_email, type, title, message)
      VALUES (
        LOWER(v_event.proposed_by_email),
        'workshop_approved',
        'Workshop Approved: ' || v_event.title,
        'Your workshop proposal "' || v_event.title || '" scheduled for ' || v_date_label
          || ' has been approved and published on News & Events.'
      );
    END IF;

    -- Fan-out notifications strictly to respective eligible member groups
    WITH recipients AS (
      SELECT DISTINCT LOWER(TRIM(email)) AS recipient_email
      FROM (
        SELECT dv.email
        FROM public.doctor_verifications dv
        WHERE 'Doctor' = ANY(v_event.allowed_roles)
          AND dv.status = 'Approved'
          AND COALESCE(TRIM(dv.email), '') <> ''
        UNION ALL
        SELECT pav.email
        FROM public.patient_advocate_verifications pav
        WHERE 'Patient Advocate' = ANY(v_event.allowed_roles)
          AND pav.status = 'Approved'
          AND COALESCE(TRIM(pav.email), '') <> ''
        UNION ALL
        SELECT pp.email
        FROM public.patient_profiles pp
        WHERE 'Patient' = ANY(v_event.allowed_roles)
          AND COALESCE(TRIM(pp.email), '') <> ''
        UNION ALL
        SELECT pr.email
        FROM public.patient_registrations pr
        WHERE 'Patient' = ANY(v_event.allowed_roles)
          AND COALESCE(TRIM(pr.email), '') <> ''
      ) all_emails
      WHERE LOWER(TRIM(email)) <> LOWER(COALESCE(v_event.proposed_by_email, ''))
    )
    INSERT INTO public.notifications (recipient_email, type, title, message)
    SELECT
      r.recipient_email,
      'workshop_announcement',
      'New Workshop: ' || v_event.title,
      COALESCE(NULLIF(v_event.hospital_name, '') || ' is hosting ', 'Shaktipeeth is hosting ')
        || '"' || v_event.title || '" (' || v_event.mode || ') on ' || v_date_label
        || '. Open News & Events to reserve your seat.'
    FROM recipients r;

    GET DIAGNOSTICS v_notified = ROW_COUNT;

  ELSIF p_decision = 'reject' THEN
    UPDATE public.consortium_events
    SET status = 'rejected',
        rejection_reason = NULLIF(TRIM(COALESCE(p_reason, '')), ''),
        updated_at = now()
    WHERE id = p_event_id;

    IF COALESCE(v_event.proposed_by_email, '') <> '' THEN
      INSERT INTO public.notifications (recipient_email, type, title, message)
      VALUES (
        LOWER(v_event.proposed_by_email),
        'workshop_rejected',
        'Workshop Needs Revision: ' || v_event.title,
        'Your workshop proposal "' || v_event.title || '" was not approved.'
          || CASE WHEN COALESCE(TRIM(p_reason), '') <> '' THEN ' Reason: ' || TRIM(p_reason) ELSE '' END
      );
    END IF;

  ELSIF p_decision = 'complete' THEN
    UPDATE public.consortium_events
    SET status = 'completed',
        updated_at = now()
    WHERE id = p_event_id;
  END IF;

  RETURN v_notified;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_review_workshop(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_workshop(uuid, text, text) TO authenticated;

-- 11. RPC: Admin grants or declines host attendee list access
CREATE OR REPLACE FUNCTION public.admin_decide_attendee_list_access(
  p_event_id uuid,
  p_grant boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event public.consortium_events%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required.';
  END IF;

  SELECT ce.* INTO v_event
  FROM public.consortium_events ce
  WHERE ce.id = p_event_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Workshop not found.';
  END IF;

  UPDATE public.consortium_events
  SET attendee_list_access = CASE WHEN p_grant THEN 'granted' ELSE 'denied' END,
      updated_at = now()
  WHERE id = p_event_id;

  IF COALESCE(v_event.proposed_by_email, '') <> '' THEN
    INSERT INTO public.notifications (recipient_email, type, title, message)
    VALUES (
      LOWER(v_event.proposed_by_email),
      'workshop_list_access',
      CASE WHEN p_grant THEN 'Attendee List Approved: ' ELSE 'Attendee List Declined: ' END || v_event.title,
      CASE WHEN p_grant
        THEN 'Admin granted you access to view and export the participant list for "' || v_event.title || '".'
        ELSE 'Admin declined your request to access the participant list for "' || v_event.title || '".'
      END
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_decide_attendee_list_access(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_decide_attendee_list_access(uuid, boolean) TO authenticated;

-- 12. RPC: Gated attendee list fetch (Admin always; proposing doctor ONLY when granted)
CREATE OR REPLACE FUNCTION public.get_workshop_attendees(p_event_id uuid)
RETURNS TABLE (
  id uuid,
  name text,
  email text,
  organization text,
  participant_role text,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text := LOWER(COALESCE((auth.jwt() ->> 'email'::text), ''));
  v_event public.consortium_events%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT ce.* INTO v_event
  FROM public.consortium_events ce
  WHERE ce.id = p_event_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Workshop not found.';
  END IF;

  IF NOT (
    public.is_admin()
    OR (
      (v_event.proposed_by_user_id = v_uid OR LOWER(COALESCE(v_event.proposed_by_email, '')) = v_email)
      AND v_event.attendee_list_access = 'granted'
    )
  ) THEN
    RAISE EXCEPTION 'Attendee list access has not been granted for this workshop.';
  END IF;

  RETURN QUERY
  SELECT
    er.id,
    er.name,
    er.email,
    er.organization,
    er.participant_role,
    er.created_at
  FROM public.event_registrations er
  WHERE er.event_id = p_event_id
  ORDER BY er.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_workshop_attendees(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_workshop_attendees(uuid) TO authenticated;

COMMIT;
