-- 0014_workshop_reminders.sql
-- Adds Admin RPC to send workshop reminder notifications (optionally including the private
-- meeting link strictly to enrolled participants only).

BEGIN;

CREATE OR REPLACE FUNCTION public.admin_send_workshop_reminder(
  p_event_id uuid,
  p_message text DEFAULT NULL,
  p_include_meeting_link boolean DEFAULT false
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event public.consortium_events%ROWTYPE;
  v_meeting_link text;
  v_date_label text;
  v_days_away integer;
  v_when_label text;
  v_body text;
  v_sent integer := 0;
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

  IF v_event.status <> 'published' THEN
    RAISE EXCEPTION 'Reminders can only be sent for published workshops.';
  END IF;

  IF p_include_meeting_link THEN
    SELECT wpd.meeting_link INTO v_meeting_link
    FROM public.workshop_private_details wpd
    WHERE wpd.event_id = p_event_id;
  END IF;

  v_date_label := to_char(v_event.event_date AT TIME ZONE 'Asia/Kolkata', 'DD Mon YYYY, HH12:MI AM') || ' IST';
  v_days_away := ((v_event.event_date AT TIME ZONE 'Asia/Kolkata')::date - (now() AT TIME ZONE 'Asia/Kolkata')::date);

  IF v_days_away <= 0 THEN
    v_when_label := 'today';
  ELSIF v_days_away = 1 THEN
    v_when_label := 'tomorrow';
  ELSE
    v_when_label := 'in ' || v_days_away || ' days';
  END IF;

  v_body := 'Reminder: "' || v_event.title || '" starts ' || v_when_label || ' (' || v_date_label || ').'
    || CASE WHEN COALESCE(TRIM(p_message), '') <> '' THEN ' ' || TRIM(p_message) ELSE '' END
    || CASE WHEN p_include_meeting_link AND COALESCE(TRIM(v_meeting_link), '') <> ''
            THEN ' Join link: ' || TRIM(v_meeting_link)
            ELSE ''
       END;

  WITH attendees AS (
    SELECT DISTINCT LOWER(TRIM(er.email)) AS recipient_email
    FROM public.event_registrations er
    WHERE er.event_id = p_event_id
      AND COALESCE(TRIM(er.email), '') <> ''
  )
  INSERT INTO public.notifications (recipient_email, type, title, message)
  SELECT
    a.recipient_email,
    'workshop_reminder',
    'Workshop Reminder (' || v_when_label || '): ' || v_event.title,
    v_body
  FROM attendees a;

  GET DIAGNOSTICS v_sent = ROW_COUNT;
  RETURN v_sent;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_send_workshop_reminder(uuid, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_send_workshop_reminder(uuid, text, boolean) TO authenticated;

COMMIT;
