-- 1. Patient Profiles
create table if not exists public.patient_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  blood_group text,
  allergies text,
  current_medications text,
  emergency_contact_name text,
  emergency_contact_phone text,
  emergency_contact_relation text,
  updated_at timestamptz not null default now()
);
alter table public.patient_profiles enable row level security;
create policy "Users can manage their own profile"
on public.patient_profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2. Patient Bookmarks (Saved Trials)
create table if not exists public.patient_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  trial_id text not null,
  created_at timestamptz not null default now(),
  unique(user_id, trial_id)
);
alter table public.patient_bookmarks enable row level security;
create policy "Users can manage their own bookmarks"
on public.patient_bookmarks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3. News Items
create table if not exists public.news_items (
  id text primary key,
  title text not null,
  date text not null,
  category text not null,
  summary text not null,
  image text not null,
  status text not null default 'Published',
  created_at timestamptz not null default now()
);
alter table public.news_items enable row level security;
create policy "Anyone can read active news" on public.news_items for select using (status = 'Published');
create policy "Admins can manage news" on public.news_items for all using (public.is_admin()) with check (public.is_admin());

-- 4. Resources
create table if not exists public.resources (
  id text primary key,
  title text not null,
  category text not null,
  description text not null,
  format text not null,
  url text,
  created_at timestamptz not null default now()
);
alter table public.resources enable row level security;
create policy "Anyone can read resources" on public.resources for select using (true);
create policy "Admins can manage resources" on public.resources for all using (public.is_admin()) with check (public.is_admin());

-- 5. Storage Buckets for Documents
insert into storage.buckets (id, name, public) values ('documents', 'documents', false) on conflict do nothing;
create policy "Users can upload their own documents" on storage.objects for insert with check ( bucket_id = 'documents' and auth.uid() is not null );
create policy "Users can read their own documents" on storage.objects for select using ( bucket_id = 'documents' and auth.uid() is not null );
create policy "Admins can access all documents" on storage.objects for all using ( bucket_id = 'documents' and public.is_admin() ) with check ( public.is_admin() );
