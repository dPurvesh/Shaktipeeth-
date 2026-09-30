-- 1. Create Patient Doctor Connections Table
create table if not exists public.patient_doctor_connections (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references public.patient_registrations(id) on delete cascade,
  doctor_id uuid references public.doctor_verifications(id) on delete cascade,
  patient_email text not null,
  doctor_email text not null,
  status text not null check (status in ('Pending', 'Approved', 'Rejected')),
  consent_expires_at timestamp,
  created_at timestamp default now()
);

alter table public.patient_doctor_connections enable row level security;
create policy "Doctors can manage their connections" on public.patient_doctor_connections for all using (
  lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
);
create policy "Patients can manage their connections" on public.patient_doctor_connections for all using (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
);

-- 2. Create Patient Consents Table
create table if not exists public.patient_consents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references public.patient_registrations(id) on delete cascade,
  doctor_id uuid references public.doctor_verifications(id) on delete cascade,
  patient_email text not null,
  doctor_email text not null,
  trial_id text references public.trials(id) on delete cascade,
  sponsor_name text not null,
  consent_status text not null check (consent_status in ('pending', 'approved', 'declined')),
  consent_requested_at timestamp default now(),
  consent_given_at timestamp
);

alter table public.patient_consents enable row level security;
create policy "Doctors can read and insert consents they initiated" on public.patient_consents for all using (
  lower(doctor_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
);
create policy "Patients can read and update their own consents" on public.patient_consents for all using (
  lower(patient_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
);
