-- Run automatically after migrations by `supabase db reset`. Only seeds
-- data that has no auth.users dependency -- admin bootstrap and test
-- accounts need real Supabase Auth users and are out of scope for this
-- file (see Pre-Work step 4 in the PRD: first admin is promoted by hand in
-- the dashboard).
insert into item_types (label, carbon_g) values
  ('도서', 500),
  ('학용품', 200),
  ('교구', 1200),
  ('의자/책상', 3000)
on conflict do nothing;
