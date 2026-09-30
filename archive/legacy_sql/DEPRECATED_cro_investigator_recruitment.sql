-- Additive CRO investigator recruitment feature. No patient tables are read,
-- joined, or granted to CRO users by this migration.

ALTER TABLE public.trials
  ADD COLUMN IF NOT EXISTS needs_cro_recruitment boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS target_investigator_specialty text,
  ADD COLUMN IF NOT EXISTS target_investigator_count integer;

CREATE TABLE IF NOT EXISTS public.trial_cro_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  cro_email text NOT NULL,
  pharma_email text NOT NULL,
  message text,
  status text NOT NULL DEFAULT 'Requested' CHECK (status IN ('Requested','Accepted','Rejected','Closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (trial_id, cro_email)
);

CREATE TABLE IF NOT EXISTS public.trial_cro_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  cro_email text NOT NULL,
  pharma_email text NOT NULL,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Fulfilled','Closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  UNIQUE (trial_id, cro_email)
);

CREATE TABLE IF NOT EXISTS public.cro_doctor_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  cro_email text NOT NULL,
  doctor_email text NOT NULL,
  message text,
  status text NOT NULL DEFAULT 'Invited' CHECK (status IN ('Invited','Accepted','Declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  UNIQUE (trial_id, cro_email, doctor_email)
);

CREATE TABLE IF NOT EXISTS public.trial_investigators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  doctor_email text NOT NULL,
  cro_email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (trial_id, doctor_email)
);

CREATE INDEX IF NOT EXISTS trial_cro_requests_pharma_idx ON public.trial_cro_requests(pharma_email, status);
CREATE INDEX IF NOT EXISTS trial_cro_assignments_cro_idx ON public.trial_cro_assignments(cro_email, status);
CREATE INDEX IF NOT EXISTS cro_doctor_invitations_doctor_idx ON public.cro_doctor_invitations(doctor_email, status);

ALTER TABLE public.trial_cro_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_cro_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cro_doctor_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_investigators ENABLE ROW LEVEL SECURITY;

-- Deliberately no policy grants CRO access to patient tables. These policies
-- expose only CRO recruitment records and trial metadata.
DROP POLICY IF EXISTS "CRO recruitment request participants" ON public.trial_cro_requests;
DROP POLICY IF EXISTS "CRO assignment participants" ON public.trial_cro_assignments;
DROP POLICY IF EXISTS "CRO invitation participants" ON public.cro_doctor_invitations;
DROP POLICY IF EXISTS "Trial investigator participants" ON public.trial_investigators;
DROP POLICY IF EXISTS "Trial investigator doctor acceptance" ON public.trial_investigators;

CREATE POLICY "CRO recruitment request participants" ON public.trial_cro_requests FOR ALL
USING (lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', auth.jwt() -> 'user_metadata' ->> 'role', '') = 'Admin')
WITH CHECK (lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', auth.jwt() -> 'user_metadata' ->> 'role', '') = 'Admin');
CREATE POLICY "CRO assignment participants" ON public.trial_cro_assignments FOR ALL
USING (lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', auth.jwt() -> 'user_metadata' ->> 'role', '') = 'Admin')
WITH CHECK (lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', auth.jwt() -> 'user_metadata' ->> 'role', '') = 'Admin');
CREATE POLICY "CRO invitation participants" ON public.cro_doctor_invitations FOR ALL
USING (lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', auth.jwt() -> 'user_metadata' ->> 'role', '') = 'Admin')
WITH CHECK (lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', auth.jwt() -> 'user_metadata' ->> 'role', '') = 'Admin');
CREATE POLICY "Trial investigator participants" ON public.trial_investigators FOR SELECT
USING (lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email','')) OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role', auth.jwt() -> 'user_metadata' ->> 'role', '') = 'Admin');
CREATE POLICY "Trial investigator doctor acceptance" ON public.trial_investigators FOR INSERT
WITH CHECK (lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email','')));
