-- 0025_remove_membership_requests.sql
-- Removes the legacy public.membership_applications table (0 DB dependencies,
-- 1 test row MEM1 / mem@gmail.com) and adds status tracking to public.contact_messages
-- so all Express Interest submissions live in one unified table.

BEGIN;

ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'New';

ALTER TABLE public.contact_messages
  DROP CONSTRAINT IF EXISTS contact_messages_status_check;

ALTER TABLE public.contact_messages
  ADD CONSTRAINT contact_messages_status_check
  CHECK (status = ANY (ARRAY['New'::text, 'Reviewed'::text, 'Resolved'::text]));

DROP TABLE IF EXISTS public.membership_applications;

COMMIT;
