-- Minimal stand-in for Supabase's `storage` schema, just enough to exercise
-- the policies in 20260101000004_storage.sql against local Postgres.
create schema storage;

create table storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false
);

create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name text not null,
  owner uuid,
  created_at timestamptz not null default now()
);

alter table storage.objects enable row level security;

-- Real storage.foldername returns all path segments but the last.
create function storage.foldername(name text) returns text[]
language sql immutable
as $$
  select (string_to_array(name, '/'))[1 : greatest(array_length(string_to_array(name, '/'), 1) - 1, 0)];
$$;

grant usage on schema storage to anon, authenticated, service_role;
grant select, insert on storage.buckets to anon, authenticated, service_role;
grant select, insert on storage.objects to anon, authenticated, service_role;
