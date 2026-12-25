-- Tracks genuine email verification status synced automatically from Supabase Auth (auth.users).
-- Safe/idempotent: uses IF NOT EXISTS and CREATE OR REPLACE.

alter table if exists public.stakeholder_verification_requests
  add column if not exists email_verified boolean not null default false,
  add column if not exists email_verified_at timestamptz;

alter table if exists public.patient_registrations
  add column if not exists email_verified boolean not null default false,
  add column if not exists email_verified_at timestamptz;

create or replace function public.sync_email_verification_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null
     and (old.email_confirmed_at is null or new.email_confirmed_at <> old.email_confirmed_at) then
    if to_regclass('public.stakeholder_verification_requests') is not null then
      update public.stakeholder_verification_requests
      set email_verified = true,
          email_verified_at = new.email_confirmed_at
      where lower(email) = lower(new.email);
    end if;

    if to_regclass('public.patient_registrations') is not null then
      update public.patient_registrations
      set email_verified = true,
          email_verified_at = new.email_confirmed_at
      where lower(email) = lower(new.email);
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_sync_email_verification on auth.users;

create trigger trg_sync_email_verification
  after update of email_confirmed_at on auth.users
  for each row
  execute function public.sync_email_verification_status();
