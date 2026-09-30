-- SQL file for CRO and Pharma Collaboration Tables

create table if not exists public.pharma_drugs (
  id uuid primary key default gen_random_uuid(),
  pharma_email text not null,
  company_name text not null,
  drug_name text not null,
  therapeutic_area text not null,
  phase text not null,
  description text not null,
  status text not null default 'Active',
  created_at timestamptz not null default now()
);

alter table public.pharma_drugs enable row level security;
create policy "Pharma can insert their own drugs" on public.pharma_drugs for insert with check (lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "Pharma can read their own drugs" on public.pharma_drugs for select using (lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
-- CROs can read all drugs to request collaboration
create policy "CROs can read all drugs" on public.pharma_drugs for select using (true);


create table if not exists public.cro_pharma_collaborations (
  id uuid primary key default gen_random_uuid(),
  cro_email text not null,
  pharma_email text not null,
  drug_id uuid not null references public.pharma_drugs(id) on delete cascade,
  initiated_by text not null check (initiated_by in ('CRO', 'Pharma Company')),
  message text not null,
  status text not null default 'Pending',
  created_at timestamptz not null default now()
);

alter table public.cro_pharma_collaborations enable row level security;
create policy "CRO can insert collaborations" on public.cro_pharma_collaborations for insert with check (lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "Pharma can insert collaborations" on public.cro_pharma_collaborations for insert with check (lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "CRO can view their collaborations" on public.cro_pharma_collaborations for select using (lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "Pharma can view their collaborations" on public.cro_pharma_collaborations for select using (lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "CRO can update their collaborations" on public.cro_pharma_collaborations for update using (lower(cro_email) = lower(coalesce(auth.jwt() ->> 'email', '')));
create policy "Pharma can update their collaborations" on public.cro_pharma_collaborations for update using (lower(pharma_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- View for easy dashboard access
create or replace view public.cro_pharma_collaboration_details as
select 
  c.id,
  c.cro_email,
  c.pharma_email,
  c.drug_id,
  c.initiated_by,
  c.message,
  c.status,
  c.created_at,
  d.drug_name,
  d.therapeutic_area,
  d.phase,
  d.company_name as pharma_company_name
from public.cro_pharma_collaborations c
join public.pharma_drugs d on c.drug_id = d.id;
