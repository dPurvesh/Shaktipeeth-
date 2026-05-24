# Deployment Checklist

## Supabase

1. Run `supabase-schema.sql`.
2. Run `supabase-addon.sql` for first-class stakeholder proposal and credential verification storage. If you skip it, stakeholder proposals and verification requests fall back into `contact_messages`.
3. Create an admin user in Supabase Auth.
4. Set admin user's `app_metadata.role` to `Admin`.
5. Confirm tables are visible under Table Editor.
6. Test public insert policies with patient/contact forms.

## Frontend

1. Confirm `.env.local` has:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. Run `npm.cmd install`.
3. Run `npm.cmd run build`.
4. Run `npm.cmd run dev -- --port 5175`.
5. Local URL: `http://127.0.0.1:5175`.

## Pages To Verify

- `/`
- `/clinical-trials`
- `/clinical-trials/precision-lung-mumbai`
- `/patient-portal`
- `/stakeholder-portal`
- `/membership`
- `/resources`
- `/news-events`
- `/partners`
- `/contact`
- `/admin`

## Auth Accounts

- Create real Supabase Auth users for admin, patient, and investigator testing.
- Set admin user's `app_metadata.role` to `Admin`.
- Patient registration should start with no saved trials, no submitted applications, and no uploaded documents.
