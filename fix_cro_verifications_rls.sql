-- Fix infinite recursion in cro_verifications RLS policies
-- Run this in your Supabase SQL Editor

-- 1. Drop ALL existing policies on the table to clear out the recursion bug
DROP POLICY IF EXISTS "Public full access" ON public.cro_verifications;
DROP POLICY IF EXISTS "Anyone can submit cro verifications" ON public.cro_verifications;
DROP POLICY IF EXISTS "Admins can manage cro verifications" ON public.cro_verifications;
DROP POLICY IF EXISTS "Users can read their own cro verification" ON public.cro_verifications;

-- Also try to drop any generic unnamed policies just in case
-- (PostgreSQL does not easily let you drop policies by wildcards, so we just drop the known ones)

-- 2. Recreate the precise, non-recursive policies
CREATE POLICY "Anyone can submit cro verifications" 
ON public.cro_verifications FOR INSERT 
WITH CHECK (consent is true);

CREATE POLICY "Admins can manage cro verifications" 
ON public.cro_verifications FOR ALL 
USING (public.is_admin()) 
WITH CHECK (public.is_admin());

CREATE POLICY "Users can read their own cro verification" 
ON public.cro_verifications FOR SELECT 
USING (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
