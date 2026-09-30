# Pre-Baseline Migrations Archive

> **DO NOT APPLY THESE FILES TO ANY DATABASE.**
> These historical migration files are superseded by `supabase/migrations/0001_baseline_snapshot.sql`.

---

## Background & Historical Context

Between September 22 and September 27, 2026, these 6 migration files were an initial attempt to organize the Shaktipeeth database schema sequentially:

1. `20260922000001_core_schema.sql`
2. `20260922000002_workflow_tables.sql`
3. `20260922000003_compatibility_views.sql`
4. `20260922000004_strict_rls_security.sql`
5. `20260927000001_fix_admin_bypass.sql`
6. `20260927000002_standardize_doctor_role.sql`

## Why They Are Archived (Incomplete & Superseded)

An automated schema comparison confirmed that replaying these 6 files in order today **does not reproduce the live production schema**:

1. **8 Missing Tables**: They do not create `audit_logs`, `advocate_doctor_recommendations`, `cro_doctor_invitations`, `event_registrations`, `trial_cro_assignments`, `trial_cro_requests`, `trial_inquiries`, or `trial_investigators`.
2. **Missing Columns**: Missing critical columns like `trials.needs_cro_recruitment`, `trials.target_investigator_specialty`, `trials.duration`, etc.
3. **Missing Storage Configuration**: No creation of `storage.buckets` (`documents`) or storage RLS policies.
4. **Missing Helper Functions**: Missing workflow check functions like `check_pharma_cro_request()`.

## Canonical Starting Point

The single source of truth and canonical migration starting point for this repository is:
**`supabase/migrations/0001_baseline_snapshot.sql`**
