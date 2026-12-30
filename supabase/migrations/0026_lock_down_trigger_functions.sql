-- 0026_lock_down_trigger_functions.sql
-- Revoke direct EXECUTE privileges from PUBLIC, anon, and authenticated on
-- internal SECURITY DEFINER trigger functions in the public schema.
-- PostgreSQL executes triggers automatically regardless of caller EXECUTE grants,
-- so revoking these eliminates unnecessary PostgREST RPC exposure warnings
-- without affecting any workflow.

DO $$
DECLARE
  fn record;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'
      AND p.prosecdef = true
      AND pg_get_function_result(p.oid) = 'trigger'
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn.sig);
  END LOOP;
END;
$$;
