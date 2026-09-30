-- Create audit logs table for compliance and traceability
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL, -- e.g., 'PA_CONNECTION_REQUEST', 'PA_CONNECTION_ACCEPTED', 'PA_CONNECTION_DISCONNECTED', 'PA_DATA_ACCESS'
  actor_email text NOT NULL,
  target_email text NOT NULL,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Only authenticated users can insert logs
DROP POLICY IF EXISTS "Authenticated users can insert audit logs" ON public.audit_logs;
CREATE POLICY "Authenticated users can insert audit logs" 
ON public.audit_logs FOR INSERT 
TO authenticated 
WITH CHECK (true);

-- No public read access by default (admins can read directly or via specific policies later if needed)
DROP POLICY IF EXISTS "Public cannot read audit logs" ON public.audit_logs;
CREATE POLICY "Public cannot read audit logs" 
ON public.audit_logs FOR SELECT 
TO public 
USING (false);
