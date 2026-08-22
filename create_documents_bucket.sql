-- Enable storage schema if not already enabled (this is usually enabled by default in Supabase)
-- We use the native Supabase storage tables.

-- Insert the 'documents' bucket into storage.buckets if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies to allow authenticated users to upload documents
DROP POLICY IF EXISTS "Authenticated users can upload documents" ON storage.objects;
CREATE POLICY "Authenticated users can upload documents" 
ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'documents');

-- Create storage policies to allow anyone (anon included) to upload verification documents
DROP POLICY IF EXISTS "Anyone can upload documents" ON storage.objects;
CREATE POLICY "Anyone can upload documents" 
ON storage.objects FOR INSERT 
TO public 
WITH CHECK (bucket_id = 'documents');

-- Create storage policies to allow users to read documents
DROP POLICY IF EXISTS "Users can read documents" ON storage.objects;
CREATE POLICY "Users can read documents" 
ON storage.objects FOR SELECT 
TO public 
USING (bucket_id = 'documents');

