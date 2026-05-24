# Shaktipeeth: Clinical Trial Consortium India

## Design and Implementation Report

### 1. Project Summary

Shaktipeeth is a responsive clinical research platform for accelerating cancer and rare disease trials in India. It connects patients, investigators, hospitals, sponsors, CROs, regulators, and patient advocacy groups through a unified discovery, registration, membership, and administration experience.

### 2. Problem Statement

Clinical trials in India are often fragmented across institutions and geographies. Patients may not know where to find relevant trials, investigators may struggle with awareness and recruitment, and sponsors need reliable trial-ready sites. Shaktipeeth addresses this by providing a central platform for trial discovery, patient navigation, stakeholder collaboration, and administrative oversight.

### 3. Target Users

- Patients and caregivers seeking trial options.
- Investigators and hospitals seeking trial participation and site readiness support.
- Pharmaceutical and biotechnology sponsors.
- CROs and operational partners.
- Patient advocacy groups.
- Regulators, policy stakeholders, and consortium administrators.

### 4. Technology Stack

- Frontend: React.js with TypeScript.
- Styling: Tailwind CSS.
- Routing: React Router DOM.
- State management: React Context.
- Forms: React Hook Form with Zod validation.
- Charts: Recharts.
- Icons: Lucide React.
- Backend/database: Supabase PostgreSQL, REST API, Auth, Row Level Security.

### 5. Key Modules

Home page:
Hero, stats, focus areas, stakeholder network, news preview, partner logos, and patient CTA.

Clinical trials:
Search and filters by therapeutic area, phase, location, status, and sponsor type. Trial detail pages include eligibility, inclusion/exclusion criteria, sites, sponsor, PI, and express interest workflow.

Patient portal:
Patient registration, consent capture, login, dashboard, applications, educational resources, and English/Hindi language toggle.

Stakeholder portal:
Investigator/partner login, recruitment dashboard, credential verification signup, and trial proposal submission for hospitals, sponsors, CROs, and advocacy groups. Role-specific verification fields include NMR number for doctors/investigators, hospital registration number for hospitals, manufacturing license number for pharmaceutical companies, and CRO registration/clinical trial registration ID for CROs.

Membership:
Membership category cards, benefits, application form, and approval process.

Resources:
Publications, SOPs, checklists, training, patient education, and regulatory guidance cards.

News and events:
News cards, event list, and webinar/workshop registration.

Partners:
Partner grid, collaboration categories, and become-a-partner CTA.

Contact:
General contact form, role-specific contact options, address, phone, email, and embedded map.

Admin dashboard:
Protected route, trial add/edit/delete/status update, stakeholder credential verification queue, membership approvals, submission queues, content management, and analytics charts.

### 6. Accessibility

- Minimum 16px body text.
- High contrast mode toggle.
- Keyboard-focus styles.
- ARIA labels on navigation and icon buttons.
- Clear labels and validation messages for forms.
- Mobile-first responsive layout.
- Plain-language consent and data notices.

### 7. Security and Ethics

- Explicit consent checkboxes on patient and contact forms.
- Secure data notice on sensitive forms.
- Password strength indicators.
- Supabase Auth for role-based access.
- Row Level Security policies for public insert and admin-only reads/management.
- Admin role controlled by Supabase Auth `app_metadata.role = "Admin"`.
- Clinical disclaimer: website information is not medical advice and does not guarantee enrollment.

### 8. Database Design

Core tables:
- `trials`
- `patient_registrations`
- `trial_applications`
- `trial_inquiries`
- `membership_applications`
- `contact_messages`
- `event_registrations`
- `stakeholder_trial_proposals`
- `stakeholder_verification_requests`

The ER diagram is available in `docs/ER_DIAGRAM.md`.

### 9. Production Readiness

Completed:
- Typed frontend.
- Production build passes.
- Supabase backend integration.
- RLS schema.
- Responsive UI.
- Admin and stakeholder workflows.

Recommended next steps after demo:
- Add full audit logging.
- Add encrypted file upload for documents.
- Add email notifications.
- Add full Hindi translation for all pages.
- Add service-role backed admin provisioning script.
- Perform legal privacy review for deployment.

### 10. Demo Flow

1. Open Home and show the mission, stats, focus areas, and stakeholder network.
2. Open Clinical Trials and filter by location/status.
3. Open a trial detail page and show eligibility and Express Interest.
4. Open Patient Portal and show consent, registration, dashboard, and education.
5. Open Stakeholder Portal and submit a trial proposal.
6. Open Admin Dashboard and show protected login, trial edit, membership approval, content management, and analytics.
7. Show Supabase SQL schema and ER diagram.
