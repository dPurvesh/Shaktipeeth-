# Shaktipeeth — Clinical Trials Consortium Platform

**Project Overview**
- **Purpose**: A small consortium web app for listing clinical trials, patient registration, stakeholder (investigator/hospital/pharma/CRO) verification and trial proposals, and admin operations.
- **Primary users**: Patients, Stakeholders (investigators/hospitals/pharma/CRO), Admins, Consortium members.
- **Stack**: React + TypeScript (Vite), Tailwind CSS, Supabase (Postgres + Auth + RLS), react-hook-form + zod for forms.

**Repository layout (key files)**
- **Frontend entry**: [src/main.tsx](src/main.tsx)
- **App & pages**: [src/App.tsx](src/App.tsx), [src/pages](src/pages)
- **Context & global state**: [src/context/AppContext.tsx](src/context/AppContext.tsx)
- **Supabase client & API wrappers**: [src/lib/supabase.ts](src/lib/supabase.ts), [src/lib/supabaseApi.ts](src/lib/supabaseApi.ts)
- **Seed/demo data**: [src/data.ts](src/data.ts)
- **SQL schema & addons**: [supabase-schema.sql](supabase-schema.sql), [supabase-addon.sql](supabase-addon.sql)
- **Scripts**: [scripts/push-to-github.ps1](scripts/push-to-github.ps1)

**High-level features & flows**
- Patients: sign up, sign in, create/maintain profile, view & apply to trials.
- Stakeholders: submit verification requests (includes password creation), wait for admin approval, submit trial proposals after approval.
- Admins: protected Admin dashboard for reviewing verification requests, memberships, proposals, approving/rejecting with a final-approval checkbox to avoid accidental toggles.
- Trials: listed from remote Supabase `trials` table and merged with local seed data for demo content.

**Quick start (local development)**
1. Install dependencies:
```bash
npm install
```
2. Create a Supabase project and copy credentials to `.env` (or your environment):
- `VITE_SUPABASE_URL` — Supabase URL
- `VITE_SUPABASE_ANON_KEY` — Supabase anon key

3. Run the dev server:
```bash
npm run dev
```
4. Open http://localhost:5173 (Vite default) and test flows.

**Database setup (Supabase)**
- Apply schema files using Supabase SQL editor in this order:
  1. [supabase-schema.sql](supabase-schema.sql)
  2. [supabase-addon.sql](supabase-addon.sql)

- The addon file creates tables for stakeholder verification and proposals and also creates unique indexes for `lower(email)` and `verification_id` in `stakeholder_verification_requests`. If you see a unique index creation error due to duplicates, run the dedupe steps below before re-creating the index.

Dedupe steps (run in Supabase SQL editor if index creation fails):
```sql
-- 1) Backup
create table if not exists public.stakeholder_verification_requests_backup as
select * from public.stakeholder_verification_requests;

-- 2) Find duplicate emails
select lower(email) as email, count(*) as cnt
from public.stakeholder_verification_requests
group by lower(email)
having count(*) > 1;

-- 3) Keep only the most recent per email (destructive: deletes older duplicates)
with ranked as (
  select id,
         row_number() over (partition by lower(email) order by created_at desc) as rn
  from public.stakeholder_verification_requests
)
delete from public.stakeholder_verification_requests
where id in (select id from ranked where rn > 1);

-- 4) (Optional) De-duplicate verification_id the same way
with ranked as (
  select id,
         row_number() over (partition by verification_id order by created_at desc) as rn
  from public.stakeholder_verification_requests
)
delete from public.stakeholder_verification_requests
where id in (select id from ranked where rn > 1);
```

Then re-run the unique index creation if needed (index statements are in [supabase-addon.sql](supabase-addon.sql)).

**Admin setup**
- Create an Admin user in Supabase Auth and set app_metadata.role = 'Admin'. Example SQL (run in Supabase SQL editor or use the dashboard):
```sql
update auth.users
set raw_app_meta_data = jsonb_set(coalesce(raw_app_meta_data, '{}'), '{role}', '"Admin"')
where email = 'admin@example.com';
```
- Alternative: Create the user via Supabase Auth UI, then update `raw_app_meta_data` to include `"role": "Admin"`.
- Admin login is available at the Admin page; only users with app_metadata.role=Admin can access the Admin dashboard.

**Important code locations & responsibilities**
- **Authentication & high-level flows**: [src/context/AppContext.tsx](src/context/AppContext.tsx)
  - Coordinates login, registration flows and calls into `supabaseApi`.
- **Supabase API wrappers**: [src/lib/supabaseApi.ts](src/lib/supabaseApi.ts)
  - `fetchTrials()`, `createTrial()`, `updateTrialRecord()`, `updateTrialStatusRecord()`
  - `signUpPatient()`, `signUpStakeholder()`, `signIn()`, `signOut()`
  - `submitStakeholderVerification()` now checks for duplicate emails/verification IDs before inserting
  - `fetchAdminSubmissionSummary()` returns data used by the Admin dashboard
- **Pages**:
  - [src/pages/ClinicalTrials.tsx](src/pages/ClinicalTrials.tsx) — trial listing & search
  - [src/pages/PatientPortal.tsx](src/pages/PatientPortal.tsx) — patient registration/profile
  - [src/pages/StakeholderPortal.tsx](src/pages/StakeholderPortal.tsx) — stakeholder verification, login and proposal workflow (gates proposals until approval)
  - [src/pages/AdminDashboard.tsx](src/pages/AdminDashboard.tsx) — Admin review; includes final-approval checkbox and status at bottom-right of each verification card

**Design & UX notes**
- Forms use `react-hook-form` and `zod` for validation (look for form schemas in the page files).
- Tailwind classes are used across components; utility classes for spacing/typography follow the same design tokens used in the repo.

**Configuration & environment variables**
- Required (for local dev):
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
- Optional: configure email confirmations in Supabase project settings for production.

**Testing & debugging**
- Lint/TypeScript checks are run locally via the build tooling (Vite/TypeScript). Run the dev server and look at the browser console for runtime errors.
- To inspect API interactions, use the browser network tab or Supabase project logs.

**Deployment**
- Recommended: host frontend on Vercel / Netlify and use Supabase for backend DB + Auth.
- Ensure the environment variables are set in your deployment target.

**Common maintenance tasks**
- Add new trials: edit the `trials` table in Supabase or add demo entries in [src/data.ts](src/data.ts) for local seed content.
- Update RLS/policies: edit [supabase-schema.sql](supabase-schema.sql) and re-apply schema as needed.
- Reset a staging DB: use `pg_dump`/Supabase exports and re-apply schema + seed data.

**Developer scripts**
- `npm run dev` — run local dev server
- `scripts/push-to-github.ps1` — convenience script (Windows PowerShell) to add remote and push branch to GitHub

**Contribution & workflow**
- Fork -> feature branch -> PR -> review. Keep changes small and focused. Run the app locally and test the flows you change.

**Decisions & caveats**
- Current flow: stakeholder verification creates a Supabase Auth user at submission time so the stakeholder can sign in. If you'd rather create the auth user only after Admin final approval, update `submitStakeholderVerification()` and move `signUpStakeholder()` to the Admin approval path — see `src/lib/supabaseApi.ts`.
- Unique indexes for stakeholder emails and verification IDs are enforced in `supabase-addon.sql`. If your production DB had duplicate historic rows, run the dedupe SQL before creating indexes.

**Where to look when things go wrong**
- Authentication errors: verify Supabase environment variables and check Supabase Auth logs.
- SQL / unique index errors: check for duplicates in `stakeholder_verification_requests` table (see dedupe SQL snippet above).
- UI issues: run `npm run dev` and open the browser console for stack traces; TypeScript compile errors will surface in the terminal.

**Contacts**
- Repo owner: the GitHub remote: https://github.com/dPurvesh/Shaktipeeth-
- For questions: open an issue in the repository with reproduction steps and screenshots.

**License**
- Add your preferred license file if you want to publish this repository.

---

If you want, I can:
- Add this README.md to the repo (I added it here already),
- Create a smaller `DEVELOPER.md` with step-by-step onboarding tasks for a new teammate, or
- Modify the stakeholder flow so auth creation happens only after Admin final approval.

Which of the above should I do next?