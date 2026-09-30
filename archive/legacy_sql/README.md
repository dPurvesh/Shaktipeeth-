# Archived Legacy Root SQL Files

> [!WARNING]
> **DO NOT EXECUTE ANY OF THESE FILES ON THE LIVE DATABASE.**
> These 41 files are preserved strictly for historical, audit, and provenance reference.
> The active canonical database baseline is managed solely in `supabase/migrations/0001_baseline_snapshot.sql`.

---

## Purpose & Overview

Historically, features and fixes were prototyped and executed directly against the live database or local database instances using individual, unversioned root `.sql` scripts. In September 2026, all active schema objects, functions, storage configuration, and production-grade RLS policies were audited against the live Supabase instance and unified into `supabase/migrations/0001_baseline_snapshot.sql`.

All root `.sql` scripts were then categorized and retired into this archive.

---

## File Classification Summary

### Category A: Already Reflected in Baseline (Safe to Archive)
These files contributed schema elements, columns, or views that are fully incorporated into the live baseline:
- `add_advocate_recommendations.sql`
- `add_cancer_stage.sql`
- `add_cro_investigator_recruitment.sql`
- `add_medical_history_doc.sql`
- `add_patient_document_fields.sql`
- `add_rejection_reason.sql`
- `add_trial_application_review_audit.sql`
- `advocate_permissions.sql`
- `create_documents_bucket.sql`
- `doctor_workflows_schema.sql`
- `drop_bad_policy.sql`
- `fix_cro_verifications_rls.sql`
- `fix_pa_rls_policies.sql`
- `fix_patient_profiles_rls.sql`
- `fix_patient_profiles_schema.sql`
- `fix_storage_bucket.sql`
- `patient_enrollment_migration.sql`
- `pharma_drugs_migration.sql`
- `pharma_trials_migration.sql`
- `schema.sql` (Master unified schema, promoted to `0001_baseline_snapshot.sql`)
- `supabase-addon.sql`
- `update_research_workflow.sql`

### Category C: Dangerous, Prototype, or Superseded (Never Run)
These files contain obsolete migrations, mock/dummy data fixtures, destructive drops, or insecure `USING (true)` wildcard bypasses that have been permanently neutralized in production:
- `add_audit_logs.sql` (Superseded by baseline schema)
- `add_doctor_codes.sql` (Superseded by baseline schema)
- `add_patient_advocate.sql` (Superseded by baseline schema)
- `clean_applications.sql` (Destructive cleanup script)
- `clean_master_schema.sql` (Contained legacy wildcard policies)
- `create_all_remaining_tables.sql` (Superseded by baseline schema)
- `cro_pharma_collab.sql` (Superseded by baseline schema)
- `debug_policies.sql` (Development diagnostic script)
- `delete_prototype_trials.sql` (Data deletion fixture)
- `delete_remaining_dummy_trials.sql` (Data deletion fixture)
- `DEPRECATED_cro_investigator_recruitment.sql` (Deprecated legacy draft)
- `fix_doctor_dashboard_rls.sql` (Legacy demo script with wildcard RLS)
- `fix_priya_sharma_data.sql` (Hardcoded test data patch)
- `fix_roles.sql` (Superseded by standard role migrations)
- `mock-patient.sql` (Test data fixture)
- `supabase-cms-profiles.sql` (Superseded by baseline schema)
- `supabase-doctor-dashboard-v2.sql` (Superseded by baseline schema)
- `supabase-doctor-dashboard.sql` (Superseded by baseline schema)
- `supabase-schema.sql` (Superseded by baseline schema)
