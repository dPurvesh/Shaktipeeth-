-- Additive CRO investigator recruitment workflow.
-- This migration does not grant CRO access to patient tables or patient fields.

ALTER TABLE public.trials
  ADD COLUMN IF NOT EXISTS needs_cro_recruitment boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS target_investigator_specialty text,
  ADD COLUMN IF NOT EXISTS target_investigator_count integer;

CREATE TABLE IF NOT EXISTS public.trial_cro_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  cro_id uuid NOT NULL REFERENCES public.cro_verifications(id) ON DELETE CASCADE,
  pharma_email text NOT NULL,
  status text NOT NULL DEFAULT 'Requested'
    CHECK (status IN ('Open', 'Requested', 'Accepted', 'Rejected', 'Fulfilled', 'Closed')),
  message text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (trial_id, cro_id)
);

CREATE TABLE IF NOT EXISTS public.trial_cro_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  cro_id uuid NOT NULL REFERENCES public.cro_verifications(id) ON DELETE CASCADE,
  pharma_email text NOT NULL,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Fulfilled', 'Closed', 'Revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  UNIQUE (trial_id, cro_id)
);

CREATE TABLE IF NOT EXISTS public.cro_doctor_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  cro_id uuid NOT NULL REFERENCES public.cro_verifications(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES public.doctor_verifications(id) ON DELETE CASCADE,
  message text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Invited' CHECK (status IN ('Invited', 'Accepted', 'Declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  UNIQUE (trial_id, cro_id, doctor_id)
);

CREATE TABLE IF NOT EXISTS public.trial_investigators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id text NOT NULL REFERENCES public.trials(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES public.doctor_verifications(id) ON DELETE CASCADE,
  cro_id uuid NOT NULL REFERENCES public.cro_verifications(id) ON DELETE CASCADE,
  confirmed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (trial_id, doctor_id)
);

CREATE INDEX IF NOT EXISTS trial_cro_requests_trial_idx ON public.trial_cro_requests(trial_id, status);
CREATE INDEX IF NOT EXISTS trial_cro_requests_pharma_idx ON public.trial_cro_requests(lower(pharma_email), status);
CREATE INDEX IF NOT EXISTS trial_cro_assignments_cro_idx ON public.trial_cro_assignments(cro_id, status);
CREATE INDEX IF NOT EXISTS cro_doctor_invitations_doctor_idx ON public.cro_doctor_invitations(doctor_id, status);
CREATE INDEX IF NOT EXISTS trial_investigators_doctor_idx ON public.trial_investigators(doctor_id);

ALTER TABLE public.trial_cro_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_cro_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cro_doctor_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_investigators ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Pharma can view CRO applicants" ON public.cro_verifications;
CREATE POLICY "Pharma can view CRO applicants" ON public.cro_verifications FOR SELECT USING (EXISTS (SELECT 1 FROM public.trial_cro_requests r WHERE r.cro_id = id AND lower(r.pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))));

DROP POLICY IF EXISTS "Admin manages CRO recruitment" ON public.trial_cro_requests;
CREATE POLICY "Admin manages CRO recruitment" ON public.trial_cro_requests FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Pharma manages own CRO recruitment" ON public.trial_cro_requests;
CREATE POLICY "Pharma manages own CRO recruitment" ON public.trial_cro_requests FOR ALL USING (lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', ''))) WITH CHECK (lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
DROP POLICY IF EXISTS "Verified CROs manage recruitment requests" ON public.trial_cro_requests;
CREATE POLICY "Verified CROs manage recruitment requests" ON public.trial_cro_requests FOR SELECT USING (cro_id IN (SELECT id FROM public.cro_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) AND status = 'Approved'));
DROP POLICY IF EXISTS "Verified CROs can request recruitment" ON public.trial_cro_requests;
CREATE POLICY "Verified CROs can request recruitment" ON public.trial_cro_requests FOR INSERT WITH CHECK (cro_id IN (SELECT id FROM public.cro_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) AND status = 'Approved'));

DROP POLICY IF EXISTS "Admin manages CRO assignments" ON public.trial_cro_assignments;
CREATE POLICY "Admin manages CRO assignments" ON public.trial_cro_assignments FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Pharma creates accepted CRO assignments" ON public.trial_cro_assignments;
CREATE POLICY "Pharma creates accepted CRO assignments" ON public.trial_cro_assignments FOR INSERT WITH CHECK (lower(public.trial_cro_assignments.pharma_email) = lower(coalesce(auth.jwt() ->> 'email', '')) AND EXISTS (SELECT 1 FROM public.trials t WHERE t.id = public.trial_cro_assignments.trial_id AND lower(t.proposer_email) = lower(coalesce(auth.jwt() ->> 'email', ''))) AND EXISTS (SELECT 1 FROM public.trial_cro_requests r WHERE r.trial_id = public.trial_cro_assignments.trial_id AND r.cro_id = public.trial_cro_assignments.cro_id AND r.pharma_email = public.trial_cro_assignments.pharma_email AND r.status = 'Accepted'));
DROP POLICY IF EXISTS "Pharma reads own CRO assignments" ON public.trial_cro_assignments;
CREATE POLICY "Pharma reads own CRO assignments" ON public.trial_cro_assignments FOR SELECT USING (lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
DROP POLICY IF EXISTS "CRO reads own assignments" ON public.trial_cro_assignments;
CREATE POLICY "CRO reads own assignments" ON public.trial_cro_assignments FOR SELECT USING (cro_id IN (SELECT id FROM public.cro_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))));

DROP POLICY IF EXISTS "Admin manages CRO invitations" ON public.cro_doctor_invitations;
CREATE POLICY "Admin manages CRO invitations" ON public.cro_doctor_invitations FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "CRO manages own invitations" ON public.cro_doctor_invitations;
DROP POLICY IF EXISTS "CRO reads own invitations" ON public.cro_doctor_invitations;
CREATE POLICY "CRO reads own invitations" ON public.cro_doctor_invitations FOR SELECT USING (cro_id IN (SELECT id FROM public.cro_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) AND status = 'Approved'));
DROP POLICY IF EXISTS "CRO inserts assigned invitations" ON public.cro_doctor_invitations;
CREATE POLICY "CRO inserts assigned invitations" ON public.cro_doctor_invitations FOR INSERT WITH CHECK (public.cro_doctor_invitations.cro_id IN (SELECT id FROM public.cro_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) AND status = 'Approved') AND EXISTS (SELECT 1 FROM public.trial_cro_assignments a WHERE a.trial_id = public.cro_doctor_invitations.trial_id AND a.cro_id = public.cro_doctor_invitations.cro_id AND a.status = 'Active') AND EXISTS (SELECT 1 FROM public.doctor_verifications d WHERE d.id = public.cro_doctor_invitations.doctor_id AND d.status = 'Approved'));
DROP POLICY IF EXISTS "CRO updates assigned invitations" ON public.cro_doctor_invitations;
CREATE POLICY "CRO updates assigned invitations" ON public.cro_doctor_invitations FOR UPDATE USING (cro_id IN (SELECT id FROM public.cro_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) AND status = 'Approved')) WITH CHECK (cro_id IN (SELECT id FROM public.cro_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) AND status = 'Approved'));
DROP POLICY IF EXISTS "Doctors manage own CRO invitations" ON public.cro_doctor_invitations;
DROP POLICY IF EXISTS "Doctors read own CRO invitations" ON public.cro_doctor_invitations;
CREATE POLICY "Doctors read own CRO invitations" ON public.cro_doctor_invitations FOR SELECT USING (doctor_id IN (SELECT id FROM public.doctor_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) AND status = 'Approved'));
DROP POLICY IF EXISTS "Doctors respond to own CRO invitations" ON public.cro_doctor_invitations;
CREATE POLICY "Doctors respond to own CRO invitations" ON public.cro_doctor_invitations FOR UPDATE USING (doctor_id IN (SELECT id FROM public.doctor_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) AND status = 'Approved')) WITH CHECK (doctor_id IN (SELECT id FROM public.doctor_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) AND status = 'Approved'));

DROP POLICY IF EXISTS "Admin manages trial investigators" ON public.trial_investigators;
CREATE POLICY "Admin manages trial investigators" ON public.trial_investigators FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Doctors insert own trial investigators" ON public.trial_investigators;
CREATE POLICY "Doctors insert own trial investigators" ON public.trial_investigators FOR INSERT WITH CHECK (public.trial_investigators.doctor_id IN (SELECT id FROM public.doctor_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) AND status = 'Approved') AND EXISTS (SELECT 1 FROM public.cro_doctor_invitations i WHERE i.trial_id = public.trial_investigators.trial_id AND i.doctor_id = public.trial_investigators.doctor_id AND i.cro_id = public.trial_investigators.cro_id AND i.status = 'Accepted'));
DROP POLICY IF EXISTS "Doctors read own trial investigators" ON public.trial_investigators;
CREATE POLICY "Doctors read own trial investigators" ON public.trial_investigators FOR SELECT USING (doctor_id IN (SELECT id FROM public.doctor_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))));
DROP POLICY IF EXISTS "CRO reads recruitment investigator records" ON public.trial_investigators;
CREATE POLICY "CRO reads recruitment investigator records" ON public.trial_investigators FOR SELECT USING (cro_id IN (SELECT id FROM public.cro_verifications WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))));
DROP POLICY IF EXISTS "Pharma reads recruitment investigator records" ON public.trial_investigators;
CREATE POLICY "Pharma reads recruitment investigator records" ON public.trial_investigators FOR SELECT USING (EXISTS (SELECT 1 FROM public.trials t WHERE t.id = trial_id AND lower(t.proposer_email) = lower(coalesce(auth.jwt() ->> 'email', ''))));
