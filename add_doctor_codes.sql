-- Add this table to support Doctor Codes for Patient-Doctor connections
CREATE TABLE IF NOT EXISTS public.doctor_codes (
  doctor_code text primary key,
  doctor_email text not null unique,
  created_at timestamptz not null default now()
);

-- Turn on RLS
ALTER TABLE public.doctor_codes ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read so patients can resolve codes to emails
DROP POLICY IF EXISTS "Anyone can read doctor codes" ON public.doctor_codes;
CREATE POLICY "Anyone can read doctor codes" ON public.doctor_codes FOR SELECT USING (true);

-- Allow authenticated users to insert/update their own code
DROP POLICY IF EXISTS "Users can manage their own codes" ON public.doctor_codes;
CREATE POLICY "Users can manage their own codes" ON public.doctor_codes FOR ALL 
USING (lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
WITH CHECK (lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
