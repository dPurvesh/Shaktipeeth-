-- ==============================================================================
-- MIGRATION: 20260927000001_fix_admin_bypass.sql
-- Fix Hardcoded Admin Bypass Vulnerability & Enforce Database-Level Gate
-- ==============================================================================

-- 1. Restrict public.is_admin() to strictly check app_metadata.role and nothing else
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') ILIKE 'admin';
$$;

-- 2. Grant real database-level Admin role to admin@shaktipeeth.com
UPDATE auth.users
SET raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"Admin"}'::jsonb
WHERE email = 'admin@shaktipeeth.com';

-- 3. Strip any role from old legacy test accounts
UPDATE auth.users
SET raw_app_meta_data = raw_app_meta_data - 'role'
WHERE email IN (
  'shaktipeeth96@gmail.com',
  'admin@gmail.com',
  'newadmin@gmail.com',
  'superadmin@gmail.com'
);

-- 4. Verification check query: Confirm only admin@shaktipeeth.com carries role: Admin
SELECT 
  id, 
  email, 
  raw_app_meta_data->>'role' as app_metadata_role, 
  raw_user_meta_data->>'role' as user_metadata_role,
  created_at
FROM auth.users
WHERE email IN (
  'admin@shaktipeeth.com',
  'shaktipeeth96@gmail.com',
  'admin@gmail.com',
  'newadmin@gmail.com',
  'superadmin@gmail.com'
)
ORDER BY created_at DESC;
