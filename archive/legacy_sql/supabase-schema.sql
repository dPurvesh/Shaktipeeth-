-- Shaktipeeth: Clinical Trial Consortium India
-- Run this in Supabase SQL Editor before using live persistence.

create extension if not exists pgcrypto;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'Admin'
    or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin';
$$;

create table if not exists public.trials (
  id text primary key,
  title text not null,
  area text not null,
  phase text not null check (phase in ('Phase I', 'Phase II', 'Phase III', 'Phase IV')),
  location text not null,
  state text not null,
  status text not null check (status in ('Recruiting', 'Active', 'Completed')),
  sponsor_type text not null check (sponsor_type in ('Academic', 'Pharma/Biotech', 'Government', 'CRO')),
  sponsor text not null,
  principal_investigator text not null,
  description text not null,
  full_description text not null,
  eligibility text not null,
  inclusion text[] not null default '{}',
  exclusion text[] not null default '{}',
  sites text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.patient_registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  date_of_birth date not null check (date_of_birth <= current_date),
  gender text not null,
  state text not null,
  city text not null,
  contact text not null,
  email text not null,
  consent boolean not null check (consent is true),
  created_at timestamptz not null default now()
);

create table if not exists public.trial_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  trial_id text references public.trials(id) on delete set null,
  trial_title text not null,
  patient_email text,
  status text not null default 'Submitted' check (status in ('Submitted', 'Under Review', 'Matched')),
  consent_note text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.trial_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  diagnosis text not null,
  city text not null,
  consent boolean not null check (consent is true),
  created_at timestamptz not null default now()
);

create table if not exists public.membership_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  organization text not null,
  membership_type text not null,
  email text not null,
  message text not null,
  consent boolean not null check (consent is true),
  status text not null default 'Pending',
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  organization text not null,
  query_type text not null,
  message text not null,
  consent boolean not null check (consent is true),
  created_at timestamptz not null default now()
);

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  organization text not null,
  event text not null,
  consent boolean not null check (consent is true),
  created_at timestamptz not null default now()
);

alter table public.trials enable row level security;
alter table public.patient_registrations enable row level security;
alter table public.trial_applications enable row level security;
alter table public.trial_inquiries enable row level security;
alter table public.membership_applications enable row level security;
alter table public.contact_messages enable row level security;
alter table public.event_registrations enable row level security;

drop policy if exists "Public can read trial listings" on public.trials;
create policy "Public can read trial listings"
on public.trials for select
using (true);

drop policy if exists "Admins can manage trials" on public.trials;
create policy "Admins can manage trials"
on public.trials for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Anyone can submit patient registration" on public.patient_registrations;
create policy "Anyone can submit patient registration"
on public.patient_registrations for insert
with check (consent is true);

drop policy if exists "Admins can read patient registrations" on public.patient_registrations;
create policy "Admins can read patient registrations"
on public.patient_registrations for select
using (public.is_admin() or user_id = auth.uid());

drop policy if exists "Anyone can submit trial applications" on public.trial_applications;
create policy "Anyone can submit trial applications"
on public.trial_applications for insert
with check (consent_note <> '');

drop policy if exists "Admins and owners can read trial applications" on public.trial_applications;
create policy "Admins and owners can read trial applications"
on public.trial_applications for select
using (public.is_admin() or user_id = auth.uid());

drop policy if exists "Anyone can submit trial inquiries" on public.trial_inquiries;
create policy "Anyone can submit trial inquiries"
on public.trial_inquiries for insert
with check (consent is true);

drop policy if exists "Admins can read trial inquiries" on public.trial_inquiries;
create policy "Admins can read trial inquiries"
on public.trial_inquiries for select
using (public.is_admin());

drop policy if exists "Anyone can submit membership applications" on public.membership_applications;
create policy "Anyone can submit membership applications"
on public.membership_applications for insert
with check (consent is true);

drop policy if exists "Admins can manage membership applications" on public.membership_applications;
create policy "Admins can manage membership applications"
on public.membership_applications for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Anyone can submit contact messages" on public.contact_messages;
create policy "Anyone can submit contact messages"
on public.contact_messages for insert
with check (consent is true);

drop policy if exists "Admins can read contact messages" on public.contact_messages;
create policy "Admins can read contact messages"
on public.contact_messages for select
using (public.is_admin());

drop policy if exists "Anyone can submit event registrations" on public.event_registrations;
create policy "Anyone can submit event registrations"
on public.event_registrations for insert
with check (consent is true);

drop policy if exists "Admins can read event registrations" on public.event_registrations;
create policy "Admins can read event registrations"
on public.event_registrations for select
using (public.is_admin());

create index if not exists trials_area_idx on public.trials(area);
create index if not exists trials_status_idx on public.trials(status);
create index if not exists trials_state_idx on public.trials(state);
create index if not exists trial_applications_trial_id_idx on public.trial_applications(trial_id);

insert into public.trials (
  id,
  title,
  area,
  phase,
  location,
  state,
  status,
  sponsor_type,
  sponsor,
  principal_investigator,
  description,
  full_description,
  eligibility,
  inclusion,
  exclusion,
  sites
) values
(
  'precision-lung-mumbai',
  'Precision Targeted Therapy Study for EGFR-mutated Advanced Lung Cancer',
  'Precision Oncology',
  'Phase II',
  'Mumbai',
  'Maharashtra',
  'Recruiting',
  'Academic',
  'Tata Memorial Centre Academic Research Unit',
  'Dr. Ananya Mehta',
  'Evaluating a targeted treatment sequence for adults with EGFR-mutated non-small cell lung cancer after first-line therapy.',
  'This multicenter study evaluates response, safety, and quality-of-life outcomes for a precision treatment pathway in patients with advanced EGFR-mutated non-small cell lung cancer.',
  'Adults aged 18 years and above with confirmed advanced or metastatic non-small cell lung cancer and documented EGFR mutation.',
  array['Confirmed histology or cytology of non-small cell lung cancer.', 'Documented EGFR mutation from an accredited laboratory.', 'ECOG performance status 0-2.', 'Adequate organ function as assessed by the treating investigator.'],
  array['Uncontrolled infection or unstable medical illness.', 'Prior intolerance to the investigational drug class.', 'Pregnancy or breastfeeding.'],
  array['Tata Memorial Hospital, Mumbai', 'ACTREC, Navi Mumbai', 'Deenanath Mangeshkar Hospital, Pune']
),
(
  'breast-immunotherapy-delhi',
  'Immunotherapy Combination Study in Triple-negative Breast Cancer',
  'Immunotherapy',
  'Phase III',
  'Delhi',
  'Delhi',
  'Active',
  'Pharma/Biotech',
  'Collaborative Oncology Biotech Program',
  'Dr. Raghav Sharma',
  'Comparing standard chemotherapy with an immunotherapy combination in eligible patients with high-risk triple-negative breast cancer.',
  'This randomized study assesses whether adding immune checkpoint therapy to standard systemic treatment improves disease control in patients with high-risk triple-negative breast cancer.',
  'Women and men aged 18 years and above with high-risk or locally advanced triple-negative breast cancer.',
  array['Pathologically confirmed triple-negative breast cancer.', 'Measurable disease or high-risk early disease as per protocol.', 'No active autoimmune condition requiring systemic therapy.', 'Able to understand the consent process.'],
  array['Prior treatment with checkpoint inhibitor therapy.', 'Active uncontrolled hepatitis, HIV, or tuberculosis.', 'Any condition that may interfere with protocol adherence.'],
  array['AIIMS, New Delhi', 'Rajiv Gandhi Cancer Institute, Delhi', 'Max Institute of Cancer Care, Delhi']
)
on conflict (id) do nothing;

-- Admin setup note:
-- Create an admin user in Supabase Auth, then set its app_metadata role to "Admin".
-- This usually requires the Supabase dashboard or a secure service-role script.
