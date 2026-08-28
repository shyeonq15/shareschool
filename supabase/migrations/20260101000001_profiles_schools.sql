-- profiles, schools, RLS helper functions, and RLS policies for both tables.

create extension if not exists pgcrypto;

-- schools: teacher school info. In the full PRD this is populated exclusively
-- from Kakao Local search results (T14/T15, out of scope for this prototype).
-- kakao_place_id is nullable+unique so manually-entered schools (used by the
-- signup flow in this prototype) and Kakao-sourced rows can coexist.
create table schools (
  id uuid primary key default gen_random_uuid(),
  kakao_place_id text unique,
  name text not null,
  address text,
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null,
  nickname text not null unique,
  school_id uuid references schools (id),
  role text not null default 'teacher' check (role in ('teacher', 'admin')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index profiles_status_idx on profiles (status);

-- SECURITY DEFINER + STABLE: evaluated per-row in RLS policies without
-- recursing into profiles' own RLS, and not re-planned per row.
create function is_approved()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and status = 'approved'
  );
$$;

create function is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role = 'admin' and status = 'approved'
  );
$$;

-- Auto-create a pending profile row when a new auth user signs up.
-- Runs as the function owner (bypasses RLS), so no INSERT policy on
-- profiles is needed for signup.
create function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, nickname, school_id)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'nickname', new.id::text),
    nullif(new.raw_user_meta_data ->> 'school_id', '')::uuid
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- The profiles_update RLS policy below allows an admin to update any row
-- and a user to update their own row, but it can't restrict which *columns*
-- change. Without this guard, an approved teacher could UPDATE their own
-- row and set role = 'admin', or an admin doing a status change through the
-- approvals screen could accidentally touch nickname/school_id. This
-- trigger pins down exactly which columns each caller is allowed to touch:
-- admins may only flip status, everyone else may only edit nickname/school.
create function enforce_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- No JWT `sub` claim means this isn't coming through PostgREST/RLS as an
  -- end user -- it's the service-role client or a direct dashboard/SQL
  -- connection. Both are already fully trusted (that's how the PRD expects
  -- the very first admin to be bootstrapped), so skip the column guard.
  if auth.uid() is null then
    return new;
  end if;

  if is_admin() and new.id <> auth.uid() then
    if new.role <> old.role
      or new.nickname <> old.nickname
      or new.school_id is distinct from old.school_id
      or new.email <> old.email
      or new.full_name <> old.full_name then
      raise exception 'admins may only change status on other profiles';
    end if;
  else
    if new.role <> old.role or new.status <> old.status then
      raise exception 'only an admin may change role or status';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_enforce_update
  before update on profiles
  for each row execute function enforce_profile_update();

alter table schools enable row level security;
alter table profiles enable row level security;

-- schools: read-only to approved users. No write policies -- inserts/updates
-- only happen through a service-role client (R34).
create policy schools_select on schools
  for select
  using (is_approved());

-- profiles: a user can always read their own row (so the pending screen can
-- show their status before they're approved); admins can read every row
-- (needed for the approvals queue); everyone else needs to be approved.
create policy profiles_select on profiles
  for select
  using (id = auth.uid() or is_admin() or is_approved());

-- profiles: an approved user may update their own row (nickname/school in
-- T19, out of scope here); an admin may update any row (approve/reject).
create policy profiles_update on profiles
  for update
  using (is_admin() or (is_approved() and id = auth.uid()))
  with check (is_admin() or (is_approved() and id = auth.uid()));
