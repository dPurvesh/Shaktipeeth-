# Judge Demo Script

## 1. Opening

"Shaktipeeth is a clinical trial consortium platform for India. It is designed to connect patients, hospitals, investigators, sponsors, CROs, regulators, and advocacy groups so cancer and rare disease trials can be discovered and activated faster."

## 2. Patient Journey

1. Open the home page.
2. Click "Find a Clinical Trial".
3. Filter by city or therapeutic area.
4. Open a trial detail page.
5. Show eligibility, inclusion/exclusion criteria, hospitals, sponsor, PI, and consent note.
6. Click "Express Interest / Apply".
7. Open Patient Portal and show registration, consent, language toggle, education resources, and applications.

## 3. Stakeholder Journey

1. Open Stakeholder Portal.
2. Show metrics and recruitment pipeline.
3. Submit a verification request as a Doctor, Hospital, Pharmaceutical Company, or CRO.
4. Point out the dynamic credential field:
   - Doctor: NMR Number
   - Hospital: Hospital Registration Number / Hospital ID
   - Pharma: Manufacturing License Number
   - CRO: CRO Registration Number / Clinical Trial Registration ID
5. Submit a trial proposal as a hospital/sponsor/investigator.
6. Explain that this feeds consortium review and site readiness.

## 4. Admin Journey

1. Open `/admin`.
2. Login with an approved admin Supabase user.
3. Show analytics charts.
4. Add a trial.
5. Edit an existing trial.
6. Update trial status.
7. Approve or reject a stakeholder credential verification request.
8. Approve a membership request.
9. Cycle content items through Draft, Review, and Published.

## 5. Security Talking Points

- Patient consent is mandatory before any sensitive submission.
- Supabase Row Level Security is enabled.
- Public users can submit forms but cannot read private data.
- Admin actions require Supabase Auth role metadata.
- Patient data is used only for trial matching and navigation.

## 6. Closing

"The platform is ready as an MVP demonstration: it is responsive, accessible, Supabase-backed, role-aware, and covers patient, stakeholder, and admin workflows for a clinical trial consortium in India."
