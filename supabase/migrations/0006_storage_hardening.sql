-- ==============================================================================
-- MIGRATION 0006: STORAGE BUCKET RLS HARDENING
-- ==============================================================================

-- 1. Ensure documents bucket is private
UPDATE storage.buckets SET public = false WHERE id = 'documents';

-- 2. Drop unauthenticated public policies from baseline
DROP POLICY IF EXISTS "Anyone can upload documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can read documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated and verification uploads" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can read documents" ON storage.objects;
DROP POLICY IF EXISTS "Owners and Admins can update documents" ON storage.objects;
DROP POLICY IF EXISTS "Owners and Admins can delete documents" ON storage.objects;

-- 3. Allow authenticated users and onboarding verification uploads
CREATE POLICY "Authenticated and verification uploads"
ON storage.objects FOR INSERT
TO public
WITH CHECK (
  bucket_id = 'documents' AND (
    auth.role() = 'authenticated' OR
    (storage.foldername(name))[1] = 'verifications'
  )
);

-- 4. Allow only authenticated users to read documents (blocks anonymous scraping)
CREATE POLICY "Authenticated users can read documents"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'documents');

-- 5. Allow folder owner or Admin to update/delete
CREATE POLICY "Owners and Admins can update documents"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'documents' AND (
    (storage.foldername(name))[1] = auth.uid()::text OR
    public.is_admin()
  )
);

CREATE POLICY "Owners and Admins can delete documents"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'documents' AND (
    (storage.foldername(name))[1] = auth.uid()::text OR
    public.is_admin()
  )
);
