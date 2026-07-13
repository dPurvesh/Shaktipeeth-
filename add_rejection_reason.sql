alter table public.doctor_verifications add column if not exists rejection_reason text;
alter table public.pharma_verifications add column if not exists rejection_reason text;
alter table public.cro_verifications add column if not exists rejection_reason text;
