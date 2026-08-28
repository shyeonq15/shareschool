-- item_types, share_posts, share_post_images, share_comments: RLS + the
-- trigger-enforced rules the PRD requires (photo count, status transitions,
-- reserved-post comment lock, carbon_g snapshot). See context notes: "규칙은
-- DB에서 강제한다" -- screen-side validation is UX only, not a trust boundary.

create table item_types (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  carbon_g integer not null check (carbon_g >= 0),
  created_at timestamptz not null default now()
);

create table share_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles (id),
  title text not null,
  description text not null,
  school_level text not null,
  category text not null,
  item_type_id uuid not null references item_types (id),
  carbon_g integer not null,
  status text not null default 'available' check (status in ('available', 'reserved', 'completed')),
  reserved_by uuid references profiles (id),
  reserved_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint share_posts_valid_category check (is_valid_category(school_level, category))
);

create index share_posts_completed_author_idx on share_posts (author_id) where status = 'completed';

create table share_post_images (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references share_posts (id) on delete cascade,
  storage_path text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table share_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references share_posts (id) on delete cascade,
  author_id uuid not null references profiles (id),
  body text not null,
  created_at timestamptz not null default now()
);

-- Snapshot carbon_g from item_types at creation time (R16). Ignores
-- whatever the client sent for carbon_g -- the coefficient table is the
-- only source of truth at insert time, and future coefficient changes must
-- not retroactively change this row (context notes: "탄소량은 스냅샷").
create function share_posts_set_carbon_g()
returns trigger
language plpgsql
as $$
declare
  v_carbon_g integer;
begin
  select carbon_g into v_carbon_g from item_types where id = new.item_type_id;
  if v_carbon_g is null then
    raise exception 'unknown item_type_id %', new.item_type_id;
  end if;
  new.carbon_g := v_carbon_g;
  new.status := 'available';
  new.reserved_by := null;
  new.reserved_at := null;
  new.completed_at := null;
  return new;
end;
$$;

create trigger share_posts_before_insert
  before insert on share_posts
  for each row execute function share_posts_set_carbon_g();

-- Enforce the reservation state machine (R12-R14) and who may drive each
-- transition. Any update that touches a "content" column (title,
-- description, category, item_type_id, carbon_g, author_id) is rejected --
-- this prototype has no post-edit feature, so the only legal updates are
-- the four state actions below.
create function share_posts_enforce_transition()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status = 'completed' then
    raise exception 'completed posts cannot be changed';
  end if;

  if new.title <> old.title
    or new.description <> old.description
    or new.school_level <> old.school_level
    or new.category <> old.category
    or new.item_type_id <> old.item_type_id
    or new.carbon_g <> old.carbon_g
    or new.author_id <> old.author_id then
    raise exception 'share post content cannot be edited, only its status';
  end if;

  if old.status = 'available' and new.status = 'reserved' then
    if auth.uid() = old.author_id then
      raise exception 'the author cannot reserve their own post';
    end if;
    -- IS DISTINCT FROM (not <>): reserved_by is nullable, and a plain <>
    -- against NULL evaluates to NULL, which `if ... then` silently treats
    -- as false -- that would let a caller reserve without setting
    -- reserved_by at all.
    if new.reserved_by is distinct from auth.uid() then
      raise exception 'reserved_by must be the caller';
    end if;
    new.reserved_at := now();
    new.completed_at := null;

  elsif old.status = 'reserved' and new.status = 'available' then
    if auth.uid() is distinct from old.reserved_by and auth.uid() is distinct from old.author_id then
      raise exception 'only the reserver or the author can cancel a reservation';
    end if;
    new.reserved_by := null;
    new.reserved_at := null;
    new.completed_at := null;

  elsif old.status = 'reserved' and new.status = 'completed' then
    if auth.uid() is distinct from old.author_id then
      raise exception 'only the author can mark a post completed';
    end if;
    if new.reserved_by is distinct from old.reserved_by then
      raise exception 'reserved_by cannot change when completing';
    end if;
    new.completed_at := now();

  else
    raise exception 'invalid status transition % -> %', old.status, new.status;
  end if;

  return new;
end;
$$;

create trigger share_posts_before_update
  before update on share_posts
  for each row execute function share_posts_enforce_transition();

-- Max 4 photos per share post (R10). The "at least 1" half of R10 is
-- enforced by the write path (Server Action), not here -- see T10 report
-- note: doing it in SQL needs a deferred constraint trigger across the
-- post+images insert, which this prototype slice skips.
create function share_post_images_check_count()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from share_post_images where post_id = new.post_id) >= 4 then
    raise exception 'a share post can have at most 4 photos';
  end if;
  return new;
end;
$$;

create trigger share_post_images_before_insert
  before insert on share_post_images
  for each row execute function share_post_images_check_count();

-- Block new comments while the post is reserved (R15, AC8). Existing
-- comments are untouched -- this only fires on INSERT.
create function share_comments_check_post_status()
returns trigger
language plpgsql
as $$
declare
  v_status text;
begin
  select status into v_status from share_posts where id = new.post_id;
  if v_status = 'reserved' then
    raise exception 'cannot comment on a reserved post';
  end if;
  return new;
end;
$$;

create trigger share_comments_before_insert
  before insert on share_comments
  for each row execute function share_comments_check_post_status();

alter table item_types enable row level security;
alter table share_posts enable row level security;
alter table share_post_images enable row level security;
alter table share_comments enable row level security;

create policy item_types_select on item_types
  for select using (is_approved());
create policy item_types_write on item_types
  for all using (is_admin()) with check (is_admin());

create policy share_posts_select on share_posts
  for select using (is_approved());
create policy share_posts_insert on share_posts
  for insert with check (is_approved() and author_id = auth.uid());
create policy share_posts_update on share_posts
  for update using (is_approved()) with check (is_approved());

create policy share_post_images_select on share_post_images
  for select using (is_approved());
create policy share_post_images_insert on share_post_images
  for insert with check (
    is_approved()
    and exists (
      select 1 from share_posts
      where id = post_id and author_id = auth.uid() and status = 'available'
    )
  );

create policy share_comments_select on share_comments
  for select using (is_approved());
create policy share_comments_insert on share_comments
  for insert with check (is_approved() and author_id = auth.uid());
