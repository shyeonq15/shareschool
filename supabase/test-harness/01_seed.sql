-- Seed fixture users/data for RLS smoke tests. Run as postgres (bypasses RLS
-- as table owner) so we can set up state that itself would be RLS-blocked.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000001', 'admin@test.local', '{"full_name":"관리자","nickname":"admin-nick"}'),
  ('00000000-0000-0000-0000-000000000002', 'teacher-a@test.local', '{"full_name":"교사A","nickname":"teacher-a"}'),
  ('00000000-0000-0000-0000-000000000003', 'teacher-b@test.local', '{"full_name":"교사B","nickname":"teacher-b"}'),
  ('00000000-0000-0000-0000-000000000004', 'teacher-c@test.local', '{"full_name":"교사C","nickname":"teacher-c"}'),
  ('00000000-0000-0000-0000-000000000005', 'pending@test.local', '{"full_name":"대기중","nickname":"pending-nick"}'),
  ('00000000-0000-0000-0000-000000000006', 'rejected@test.local', '{"full_name":"거절됨","nickname":"rejected-nick"}');

update profiles set role = 'admin', status = 'approved' where id = '00000000-0000-0000-0000-000000000001';
update profiles set status = 'approved' where id in (
  '00000000-0000-0000-0000-000000000002',
  '00000000-0000-0000-0000-000000000003',
  '00000000-0000-0000-0000-000000000004'
);
update profiles set status = 'rejected' where id = '00000000-0000-0000-0000-000000000006';
-- 000005 stays 'pending' (the trigger default).

insert into item_types (id, label, carbon_g) values
  ('10000000-0000-0000-0000-000000000001', '도서', 500),
  ('10000000-0000-0000-0000-000000000002', '학용품', 200);
