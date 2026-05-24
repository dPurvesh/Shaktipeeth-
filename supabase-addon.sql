-- Optional addon for the completed stakeholder portal.
-- Run this after supabase-schema.sql if you want stakeholder trial proposals stored in Supabase.

create table if not exists public.stakeholder_trial_proposals (
  id uuid primary key default gen_random_uuid(),
  organization text not null,
  contact_name text not null,
  email text not null,
  stakeholder_type text not null,
  trial_title text not null,
  therapeutic_area text not null,
  city text not null,
  recruitment_goal integer not null check (recruitment_goal > 0),
  message text not null,
  consent boolean not null check (consent is true),
  status text not null default 'Pending review',
  created_at timestamptz not null default now()
);

alter table public.stakeholder_trial_proposals enable row level security;

drop policy if exists "Anyone can submit stakeholder proposals" on public.stakeholder_trial_proposals;
create policy "Anyone can submit stakeholder proposals"
on public.stakeholder_trial_proposals for insert
with check (consent is true);

drop policy if exists "Admins can manage stakeholder proposals" on public.stakeholder_trial_proposals;
create policy "Admins can manage stakeholder proposals"
on public.stakeholder_trial_proposals for all
using (public.is_admin())
with check (public.is_admin());

create index if not exists stakeholder_trial_proposals_status_idx on public.stakeholder_trial_proposals(status);
create index if not exists stakeholder_trial_proposals_city_idx on public.stakeholder_trial_proposals(city);

create table if not exists public.stakeholder_verification_requests (
  id uuid primary key default gen_random_uuid(),
  role_type text not null check (role_type in ('Doctor / Investigator', 'Hospital', 'Pharmaceutical Company', 'CRO')),
  full_name text not null,
  organization text not null,
  email text not null,
  phone text not null,
  city text not null,
  state text not null,
  specialization text not null,
  verification_id text not null,
  document_reference text not null,
  message text not null,
  consent boolean not null check (consent is true),
  status text not null default 'Pending verification',
  created_at timestamptz not null default now()
);

alter table public.stakeholder_verification_requests enable row level security;

drop policy if exists "Anyone can submit stakeholder verification requests" on public.stakeholder_verification_requests;
create policy "Anyone can submit stakeholder verification requests"
on public.stakeholder_verification_requests for insert
with check (consent is true);

drop policy if exists "Admins can manage stakeholder verification requests" on public.stakeholder_verification_requests;
create policy "Admins can manage stakeholder verification requests"
on public.stakeholder_verification_requests for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Users can read their own stakeholder verification request" on public.stakeholder_verification_requests;
create policy "Users can read their own stakeholder verification request"
on public.stakeholder_verification_requests for select
using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

create index if not exists stakeholder_verification_requests_status_idx on public.stakeholder_verification_requests(status);
create index if not exists stakeholder_verification_requests_role_type_idx on public.stakeholder_verification_requests(role_type);

-- Ensure stakeholder emails and verification IDs are unique to prevent duplicate accounts/requests
create unique index if not exists stakeholder_verification_requests_email_unique_idx on public.stakeholder_verification_requests (lower(email));
create unique index if not exists stakeholder_verification_requests_verification_id_unique_idx on public.stakeholder_verification_requests (verification_id);
