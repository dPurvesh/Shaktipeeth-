# Shaktipeeth Database ER Diagram

Paste this Mermaid diagram into GitHub, Mermaid Live, or your report.

```mermaid
erDiagram
  AUTH_USERS ||--o{ PATIENT_REGISTRATIONS : owns
  AUTH_USERS ||--o{ TRIAL_APPLICATIONS : submits
  TRIALS ||--o{ TRIAL_APPLICATIONS : receives
  MEMBERSHIP_APPLICATIONS }o--|| AUTH_USERS : reviewed_by_admin
  CONTACT_MESSAGES }o--|| AUTH_USERS : reviewed_by_admin
  EVENT_REGISTRATIONS }o--|| AUTH_USERS : reviewed_by_admin
  STAKEHOLDER_TRIAL_PROPOSALS }o--|| AUTH_USERS : reviewed_by_admin
  STAKEHOLDER_VERIFICATION_REQUESTS }o--|| AUTH_USERS : reviewed_by_admin

  AUTH_USERS {
    uuid id PK
    text email
    jsonb app_metadata
    jsonb user_metadata
  }

  TRIALS {
    text id PK
    text title
    text area
    text phase
    text location
    text state
    text status
    text sponsor_type
    text sponsor
    text principal_investigator
    text description
    text full_description
    text eligibility
    text_array inclusion
    text_array exclusion
    text_array sites
    timestamptz created_at
  }

  PATIENT_REGISTRATIONS {
    uuid id PK
    uuid user_id FK
    text name
    int age
    text gender
    text diagnosis
    text location
    text contact
    text email
    boolean consent
    timestamptz created_at
  }

  TRIAL_APPLICATIONS {
    uuid id PK
    uuid user_id FK
    text trial_id FK
    text trial_title
    text patient_email
    text status
    text consent_note
    timestamptz created_at
  }

  TRIAL_INQUIRIES {
    uuid id PK
    text name
    text email
    text diagnosis
    text city
    boolean consent
    timestamptz created_at
  }

  MEMBERSHIP_APPLICATIONS {
    uuid id PK
    text name
    text organization
    text membership_type
    text email
    text message
    boolean consent
    text status
    timestamptz created_at
  }

  CONTACT_MESSAGES {
    uuid id PK
    text name
    text email
    text organization
    text query_type
    text message
    boolean consent
    timestamptz created_at
  }

  EVENT_REGISTRATIONS {
    uuid id PK
    text name
    text email
    text organization
    text event
    boolean consent
    timestamptz created_at
  }

  STAKEHOLDER_TRIAL_PROPOSALS {
    uuid id PK
    text organization
    text contact_name
    text email
    text stakeholder_type
    text trial_title
    text therapeutic_area
    text city
    int recruitment_goal
    text message
    boolean consent
    text status
    timestamptz created_at
  }

  STAKEHOLDER_VERIFICATION_REQUESTS {
    uuid id PK
    text role_type
    text full_name
    text organization
    text email
    text phone
    text city
    text state
    text specialization
    text verification_id
    text document_reference
    text message
    boolean consent
    text status
    timestamptz created_at
  }
```

## Security Model

- Public users can read trial listings.
- Public users can submit patient registrations, trial inquiries, membership applications, contact messages, event registrations, and stakeholder proposals only with explicit consent.
- Admin-only policies manage trials and review private submissions.
- Patient users can read their own trial applications.
- Admin access is controlled through Supabase Auth `app_metadata.role = "Admin"`.
- Doctor, Hospital, Pharmaceutical Company, and CRO access begins as a credential verification request and requires admin approval.
