-- ==============================================================================
-- FIX SUPABASE STORAGE 'documents' BUCKET (404 "NoSuchBucket" Resolution)
-- ==============================================================================
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/mxauxqzrhsxonaxuhhld/sql/new
--
-- Why this is needed:
-- When files are uploaded to 'documents', public URLs (e.g. /storage/v1/object/public/documents/...)
-- return: {"statusCode":"404","error":"Bucket not found","message":"Bucket not found","code":"NoSuchBucket"}
-- because the bucket was either created as private or missing the public flag and RLS policies.
-- ==============================================================================

-- 1. Ensure the 'documents' bucket exists and is configured as PUBLIC
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  true,
  52428800, -- 50MB
  ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET 
  public = true,
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

-- 2. Allow PUBLIC (anonymous & authenticated) read access to all files in 'documents'
DROP POLICY IF EXISTS "Public Access Documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
CREATE POLICY "Public Access Documents"
ON storage.objects FOR SELECT
USING ( bucket_id = 'documents' );

-- 3. Allow anonymous & authenticated uploads to 'documents'
DROP POLICY IF EXISTS "Public Upload Documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Uploads" ON storage.objects;
CREATE POLICY "Public Upload Documents"
ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'documents' );

-- 4. Allow updates to 'documents'
DROP POLICY IF EXISTS "Public Update Documents" ON storage.objects;
DROP POLICY IF EXISTS "Public Updates" ON storage.objects;
CREATE POLICY "Public Update Documents"
ON storage.objects FOR UPDATE
USING ( bucket_id = 'documents' );
