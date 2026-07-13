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

create table if not exists public.doctor_verifications (
  id uuid primary key default gen_random_uuid(),
  doctor_name text not null,
  hospital_name text not null,
  email text not null,
  phone text not null,
  city text not null,
  state text not null,
  specialization text not null,
  nmr_number text not null,
  verification_link text,
  verification_document text,
  message text not null,
  consent boolean not null check (consent is true),
  status text not null default 'Pending verification',
  created_at timestamptz not null default now()
);

alter table public.doctor_verifications enable row level security;
create policy "Anyone can submit doctor verifications" on public.doctor_verifications for insert with check (consent is true);
create policy "Admins can manage doctor verifications" on public.doctor_verifications for all using (public.is_admin()) with check (public.is_admin());
create policy "Users can read their own doctor verification" on public.doctor_verifications for select using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
create unique index if not exists doctor_verifications_email_idx on public.doctor_verifications (lower(email));
create index if not exists doctor_verifications_status_idx on public.doctor_verifications(status);

create table if not exists public.pharma_verifications (
  id uuid primary key default gen_random_uuid(),
  contact_name text not null,
  company_name text not null,
  email text not null,
  phone text not null,
  city text not null,
  state text not null,
  specialization text not null,
  manufacturing_license text not null,
  verification_link text,
  verification_document text,
  message text not null,
  consent boolean not null check (consent is true),
  status text not null default 'Pending verification',
  created_at timestamptz not null default now()
);

alter table public.pharma_verifications enable row level security;
create policy "Anyone can submit pharma verifications" on public.pharma_verifications for insert with check (consent is true);
create policy "Admins can manage pharma verifications" on public.pharma_verifications for all using (public.is_admin()) with check (public.is_admin());
create policy "Users can read their own pharma verification" on public.pharma_verifications for select using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
create unique index if not exists pharma_verifications_email_idx on public.pharma_verifications (lower(email));
create index if not exists pharma_verifications_status_idx on public.pharma_verifications(status);

create table if not exists public.cro_verifications (
  id uuid primary key default gen_random_uuid(),
  contact_name text not null,
  company_name text not null,
  email text not null,
  phone text not null,
  city text not null,
  state text not null,
  specialization text not null,
  cro_registration_id text not null,
  verification_link text,
  verification_document text,
  message text not null,
  consent boolean not null check (consent is true),
  status text not null default 'Pending verification',
  created_at timestamptz not null default now()
);

alter table public.cro_verifications enable row level security;
create policy "Anyone can submit cro verifications" on public.cro_verifications for insert with check (consent is true);
create policy "Admins can manage cro verifications" on public.cro_verifications for all using (public.is_admin()) with check (public.is_admin());
create policy "Users can read their own cro verification" on public.cro_verifications for select using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
create unique index if not exists cro_verifications_email_idx on public.cro_verifications (lower(email));
create index if not exists cro_verifications_status_idx on public.cro_verifications(status);
