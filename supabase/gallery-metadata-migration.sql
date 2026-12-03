-- Run this once in Supabase SQL Editor for an existing portfolio database.
alter table public.projects
  add column if not exists image_url text,
  add column if not exists gallery_details jsonb not null default '[]'::jsonb;
