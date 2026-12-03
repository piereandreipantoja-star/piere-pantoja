-- Run this whole file in Supabase: SQL Editor → New query → Run

-- ============ TABLES ============
create table if not exists public.projects (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 120),
  summary    text check (char_length(summary) <= 400),
  description text,
  objectives text,
  problems   text,
  features   text[] not null default '{}',
  tech       text[] not null default '{}',
  year       int,
  live_url   text,
  repo_url   text,
  image_url  text,
  gallery    text[] not null default '{}',
  gallery_details jsonb not null default '[]'::jsonb,
  sort       int  not null default 0,
  created_at timestamptz not null default now()
);

alter table public.projects add column if not exists description text;
alter table public.projects add column if not exists objectives text;
alter table public.projects add column if not exists problems text;
alter table public.projects add column if not exists features text[] not null default '{}';
alter table public.projects add column if not exists image_url text;
alter table public.projects add column if not exists gallery text[] not null default '{}';
alter table public.projects add column if not exists gallery_details jsonb not null default '[]'::jsonb;

create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name)    between 1  and 100),
  email      text not null check (char_length(email)   between 3  and 200),
  message    text not null check (char_length(message) between 10 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- ============ ADMIN CHECK ============
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()); $$;

-- ============ ROW LEVEL SECURITY ============
alter table public.projects enable row level security;
alter table public.messages enable row level security;
alter table public.admins   enable row level security;

-- Projects: everyone can read; only admins can write
create policy "projects are public"      on public.projects for select using (true);
create policy "admin inserts projects"   on public.projects for insert to authenticated with check (public.is_admin());
create policy "admin updates projects"   on public.projects for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes projects"   on public.projects for delete to authenticated using (public.is_admin());

-- Messages: anyone can send; only admins can read or delete
create policy "anyone can send a message" on public.messages for insert to anon, authenticated with check (true);
create policy "admin reads messages"      on public.messages for select to authenticated using (public.is_admin());
create policy "admin deletes messages"    on public.messages for delete to authenticated using (public.is_admin());

-- Admins table: no policies = nobody can read/write it through the API.

-- ============ SAMPLE DATA (optional) ============
insert into public.projects (title, summary, tech, year, live_url, repo_url, sort) values
  ('Equipment Borrowing System', 'Inventory and borrowing tracker with role-based access for staff and admins.', '{JavaScript,Supabase,RLS}', 2026, null, null, 1),
  ('Small Business Landing Page', 'Responsive marketing site with a working contact form.', '{HTML,CSS,Vercel}', 2025, null, null, 2);

-- ============ AFTER YOU CREATE YOUR ADMIN USER ============
-- 1) Authentication → Users → Add user (your email + password, tick "Auto Confirm User")
-- 2) Then run this with YOUR email:
--
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'you@example.com';
