# Shaktipeeth Clinical Trial Consortium Platform

## 1. Project summary

Shaktipeeth is a role-based clinical-trial consortium platform. It connects patients, investigators/doctors, Pharma companies, CROs, patient advocates, and consortium administrators.

The platform supports trial discovery, patient registration and document management, verified stakeholder access, clinical-trial proposal management, patient–doctor connections, and a staged trial-enrollment workflow.

## 2. Technology stack

| Area | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS |
| Forms and validation | react-hook-form and Zod |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Supabase Auth, Postgres, Storage, Row Level Security |
| Data access | `src/lib/supabaseApi.ts` |

## 3. Main modules

| Module | Purpose |
| --- | --- |
| Public website | Home, About, Clinical Trials, Resources, News & Events, Membership, Contact, Partners, policies |
| Patient portal | Profile, documents, doctor connections, applications, active treatment, education, settings |
| Doctor portal | Patients, trial opportunities, applications, active treatments, connections, notifications |
| Admin dashboard | Trial, stakeholder, membership, content, user, and clinical-enrollment review |
| Pharma dashboard | Drug portfolio, CRO collaboration, trial proposals, formal patient-application acceptance |
| CRO dashboard | Drug-pipeline opportunities and Pharma collaboration requests |
| Patient advocate dashboard | Patient connections and patient support access |

## 4. Roles and dashboards

### Patient dashboard

The patient dashboard provides the following tabs:

- Dashboard: profile completion, application timeline, notifications, and saved-trial summary.
- Find Trials: search and filter recruiting trials.
- Applications: applications submitted by the treating doctor, including their current workflow status.
- Active Treatment: only appears after Pharma formally accepts the application.
- Profile: demographic and clinical profile fields, including diagnosis, stage, medications, allergies, and emergency contact.
- My Doctors: patient–doctor connection requests and consent requests.
- Documents: secure upload, view, download, and replacement of medical documents.
- Education: clinical-trial education and resources.
- Settings: accessibility, language, and display preferences.

### Doctor / Investigator dashboard

The doctor dashboard contains:

- Dashboard: counts for patients, trials, pending connections, consent requests, and active treatments.
- My Patients: connected patient list, medical-document access, patient data editing, and consent-request action.
- Trial Opportunities: eligible trial discovery and the complete doctor-led patient enrollment form.
- My Applications: each doctor-submitted application and its workflow status.
- Active Treatments: applications accepted by Pharma, with treatment-log entry.
- Patient Connections: approval and management of patient connection requests.
- Notifications: consent outcomes, Admin clinical approval, Pharma acceptance, and rejection updates.
- Profile Settings: investigator account settings.

### Admin dashboard

The Admin dashboard contains:

- Consortium Operations Overview: KPI cards, trial and pipeline summaries.
- Manage and Add Trials: create, edit, approve, reject, and manage trial records.
- Manage and Approve Users: stakeholder verification review.
- Manage Memberships: membership request review.
- Patient Advocates: advocate verification and management.
- Content Management: news and resources management.
- Trial Enrollments: final clinical-suitability review and master enrollment registry.

For each pending doctor-submitted application, Admin can review:

- Patient medical details: cancer type, stage, biomarkers, prior treatment, performance status, clinical summary, and submitted medical document.
- Patient profile medical document, when available.
- Treating doctor: name, hospital, medical registration number, verification status, and patient–doctor connection status.
- Trial being requested and assigned Pharma company.

### Pharma dashboard

The Pharma dashboard contains:

- Drug Portfolio: company drug records.
- Active CRO Collaborations and Inbound CRO Requests.
- Trial Proposals: submit and monitor proposed trials.
- Patient Enrollments: formal acceptance queue and accepted enrollments.

The formal-acceptance queue intentionally shows the minimum operational data: patient name, email, cancer type, cancer stage, treating doctor, and trial. It does not display the clinical summary, treatment history, phone number, or medical documents in the UI.

### CRO and patient advocate dashboards

- CRO: browse Pharma drug opportunities, send collaboration requests, and track accepted collaborations.
- Patient advocate: maintain approved patient connections, review patient information allowed by consent, and support referral/connection activity.

## 5. Doctor-led trial application workflow

```text
Doctor selects a connected patient and a recruiting/active trial
        |
        v
Doctor completes the enrollment form and attaches medical history if required
        |
        v
Application status: Pending Admin Approval
        |
        +--> Patient sees it immediately in Patient Dashboard > Applications
        |
        v
Admin performs final clinical suitability decision
  - verifies patient–doctor connection
  - verifies doctor credentials
  - reviews medical data and documents
  - checks cancer type, stage, and trial suitability
        |
        +--> Reject: Rejected by Admin
        |
        v
Application status: Pending Pharma Acceptance
        |
        v
Assigned Pharma company performs formal acceptance
        |
        +--> Decline: Rejected by Pharma
        |
        v
Application status: Accepted / Trial Accepted
        |
        +--> Doctor Dashboard > My Applications and Notifications
        +--> Doctor Dashboard > Active Treatments
        +--> Patient Dashboard > Active Treatment
```

Important distinction: Admin makes the final clinical decision. Pharma does not repeat the clinical review; Pharma gives the formal acceptance after Admin approval.

## 6. Database workflow and key tables

| Table | Purpose |
| --- | --- |
| `trials` | Published and proposed clinical trials, including proposer/Pharma email |
| `trial_applications` | Doctor-led patient enrollment applications and workflow status |
| `patient_profiles` | Patient profile and medical-document reference |
| `patient_registrations` | Patient registration and identity linkage |
| `patient_doctor_connections` | Consent-based patient–doctor relationship |
| `doctor_verifications` | Doctor/investigator verification data |
| `pharma_verifications` | Pharma company verification data |
| `medical_documents` | Optional additional patient medical documents |
| `patient_consents` | Consent requests sent by doctors to patients |
| `treatment_logs` | Clinical follow-up records for active treatments |

## 7. Trial-application statuses

| Status | Meaning | Primary viewer/action |
| --- | --- | --- |
| `Pending Admin Approval` | Doctor has submitted an application for a patient | Admin clinical review; visible to patient and doctor |
| `Pending Pharma Acceptance` | Admin has made the final clinical approval | Assigned Pharma formal acceptance; visible to patient and doctor |
| `Accepted` | Pharma has formally accepted the Admin-approved application | Appears as active treatment for patient and doctor |
| `Rejected by Admin` | Application did not pass clinical suitability review | Visible to doctor and patient |
| `Rejected by Pharma` | Pharma did not give formal acceptance | Visible to doctor and patient |
| `Withdrawn` | Application was withdrawn | Visible in application history |

## 8. Required Supabase configuration

The frontend uses these environment variables in `.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Database scripts should be applied in this order for a fresh project:

1. `supabase-schema.sql`
2. `supabase-addon.sql`
3. Any feature migrations required by the repository
4. `fix_patient_profiles_schema.sql`
5. `add_trial_application_review_audit.sql`

The last script is required for the current enrollment workflow. It adds the missing `trial_applications` fields, workflow statuses, indexes, and review audit fields.

## 9. Important source files

| File | Responsibility |
| --- | --- |
| `src/App.tsx` | Application routing |
| `src/context/AppContext.tsx` | Auth state, global data, toasts, and shared trial state |
| `src/lib/supabase.ts` | Supabase client configuration |
| `src/lib/supabaseApi.ts` | Database and storage operations |
| `src/pages/PatientPortal.tsx` | Patient portal and active-treatment tab |
| `src/pages/DoctorDashboard.tsx` | Doctor dashboard shell |
| `src/components/doctor/TrialOpportunities.tsx` | Doctor-led patient application submission |
| `src/components/doctor/DoctorApplications.tsx` | Doctor application tracking |
| `src/components/doctor/ActiveTreatments.tsx` | Doctor active-treatment list and logs |
| `src/pages/AdminDashboard.tsx` | Admin clinical suitability review |
| `src/pages/PharmaDashboard.tsx` | Pharma formal acceptance queue |
| `add_trial_application_review_audit.sql` | Trial application compatibility and workflow migration |

## 10. Local setup and commands

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173
npm.cmd run build
```

If port `5173` is already occupied, Vite selects the next available port, such as `5174`.

## 11. Verification completed

- Dependencies are installed.
- The production build completes successfully.
- Supabase connectivity was checked successfully for `trials`, `trial_applications`, `patient_profiles`, `patient_doctor_connections`, and `doctor_verifications`.
- The live database was found to be an older schema missing `trial_applications.doctor_contact`; this is corrected by running `add_trial_application_review_audit.sql`.
- The Patient Active Treatment tab, Admin review stage, Pharma acceptance stage, doctor notifications, and doctor Active Treatments are connected in the application code.

## 12. Security and production recommendation

The current project contains broad demo-style Supabase policies in some schema files. This is acceptable for local demonstration only, not real clinical deployment.

Before production use, implement strict Row Level Security and server-side authorization so that:

- Patients can access only their own profile, documents, and applications.
- Doctors can access only patients with an approved connection.
- Admins can access clinical-review data.
- Pharma users can access only the assigned applications and only the approved limited dataset.
- Workflow status changes are enforced server-side and cannot be bypassed from the browser.

## 13. Known operational requirement

Run `add_trial_application_review_audit.sql` in Supabase SQL Editor before testing the doctor-to-Admin-to-Pharma workflow. Once it completes, refresh the application and test one complete application using a connected, verified doctor and a trial with a valid `proposer_email` matching the Pharma account.
