# Deployment Checklist

## Supabase

1. Apply versioned migrations under `supabase/migrations/` in order: `0001` through `0012`.
2. Legacy pre-baseline scripts are archived under `supabase/archive/legacy_sql/` (do not run for fresh setups).
3. Create an admin user in Supabase Auth and set `app_metadata.role` to `Admin`.
4. Confirm tables, views (`pharma_trial_applications_view`, `patient_connected_doctors_view`, `patient_connected_advocates_view`, `public_verified_directory_view`, `doctor_research_opportunities`), and storage buckets (`documents`, `news-media`) are present.
5. Before external launch/demo, rotate all test credentials and enable **Leaked Password Protection** in Auth → Settings → Password Security.

## Frontend (Vercel)

1. Confirm environment variables are set in Vercel (Preview / Production) or `.env.local`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. Ensure `vercel.json` is present in the repo root (SPA catch-all rewrite to `/index.html`).
3. Run:
   - `npm install`
   - `npx tsc --noEmit -p tsconfig.json`
   - `npm run lint`
   - `npm test`
   - `npm run build`

## Pages To Verify

- `/`
- `/clinical-trials`
- `/clinical-trials/:trialId` (including live `NCT...` trials)
- `/patient-portal`
- `/stakeholder-portal` & `/stakeholder-portal/verify`
- `/doctor-dashboard`, `/advocate-dashboard`, `/pharma-dashboard`, `/cro-dashboard`
- `/membership`, `/resources`, `/news-events`, `/partners`, `/contact`
- `/admin`
