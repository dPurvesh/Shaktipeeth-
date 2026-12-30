-- ==============================================================================
-- MIGRATION 0011: Normalize InitPlan wrapper for auth.jwt() in RLS policies
-- Replaces `( SELECT (auth.jwt() ->> 'email'::text))` with
--          `(( SELECT auth.jwt()) ->> 'email'::text)`
-- so Supabase advisor recognizes auth.jwt() as an InitPlan (0003).
-- ==============================================================================

DO $$
DECLARE
  pol record;
  new_qual text;
  new_with_check text;
  roles_sql text;
  cmd_sql text;
  stmt text;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        COALESCE(qual, '') LIKE '%( SELECT (auth.jwt() ->> ''email''::text))%'
        OR COALESCE(with_check, '') LIKE '%( SELECT (auth.jwt() ->> ''email''::text))%'
      )
  LOOP
    new_qual := CASE
      WHEN pol.qual IS NOT NULL THEN
        replace(pol.qual, '( SELECT (auth.jwt() ->> ''email''::text))', '(( SELECT auth.jwt()) ->> ''email''::text)')
      ELSE NULL
    END;

    new_with_check := CASE
      WHEN pol.with_check IS NOT NULL THEN
        replace(pol.with_check, '( SELECT (auth.jwt() ->> ''email''::text))', '(( SELECT auth.jwt()) ->> ''email''::text)')
      ELSE NULL
    END;

    SELECT string_agg(quote_ident(r), ', ') INTO roles_sql FROM unnest(pol.roles) AS r;
    cmd_sql := pol.cmd;

    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);

    stmt := format(
      'CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s',
      pol.policyname, pol.schemaname, pol.tablename, pol.permissive, cmd_sql, roles_sql
    );

    IF new_qual IS NOT NULL THEN
      stmt := stmt || format(' USING (%s)', new_qual);
    END IF;
    IF new_with_check IS NOT NULL THEN
      stmt := stmt || format(' WITH CHECK (%s)', new_with_check);
    END IF;

    EXECUTE stmt;
  END LOOP;
END $$;
