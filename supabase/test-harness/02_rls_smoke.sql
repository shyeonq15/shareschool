-- RLS + trigger smoke tests against the seeded fixtures. Each block runs as
-- role `authenticated` with request.jwt.claim.sub set to one of the seeded
-- users, inside its own transaction (rolled back) so tests don't interfere.
-- A \echo before each assertion names which AC/R it covers.

\set ON_ERROR_STOP off
\pset pager off

-- 000001 admin, 000002/3/4 approved teachers, 000005 pending, 000006 rejected

\echo '-- AC3: pending user reads share_posts -> 0 rows'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000005';
select count(*) as expect_0 from share_posts;
rollback;

\echo '-- AC1 equivalent: pending user can read own profile row'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000005';
select status as expect_pending from profiles where id = auth.uid();
rollback;

\echo '-- AC2 equivalent: admin sees the pending user in the approvals queue'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
select count(*) as expect_1 from profiles where status = 'pending';
rollback;

\echo '-- privilege escalation: pending user cannot self-approve'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000005';
update profiles set status = 'approved' where id = auth.uid();
rollback;

\echo '-- privilege escalation: approved teacher cannot self-promote to admin'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
update profiles set role = 'admin' where id = auth.uid();
rollback;

\echo '-- admin approves the pending user (expect UPDATE 1)'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
update profiles set status = 'approved' where id = '00000000-0000-0000-0000-000000000005';
select status as expect_approved from profiles where id = '00000000-0000-0000-0000-000000000005';
rollback;

\echo '-- AC22 equivalent: approved teacher direct-INSERTs into schools -> denied'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
insert into schools (name) values ('무단 삽입 학교');
rollback;

\echo '-- AC4: elementary school_level + secondary-only category -> CHECK violation'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
insert into share_posts (author_id, title, description, school_level, category, item_type_id)
values (auth.uid(), '책상', '책상 나눔', 'elementary', '수학', '10000000-0000-0000-0000-000000000001');
rollback;

\echo '-- carbon_g snapshot: item_type carbon_g=500 -> share_posts.carbon_g=500 regardless of client input'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
insert into share_posts (author_id, title, description, school_level, category, item_type_id, carbon_g, status)
values (auth.uid(), '책', '책 나눔', 'secondary', '국어', '10000000-0000-0000-0000-000000000001', 999999, 'completed')
returning carbon_g as expect_500, status as expect_available;
rollback;

\echo '-- setup: a real share_posts row by teacher A to react to below (kept, not rolled back)'
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
insert into share_posts (id, author_id, title, description, school_level, category, item_type_id)
values ('20000000-0000-0000-0000-000000000001', auth.uid(), '책상', '책상 나눔', 'secondary', '국어', '10000000-0000-0000-0000-000000000001');
reset role;
reset request.jwt.claim.sub;

\echo '-- AC6: 5th photo on the post -> rejected by trigger'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
insert into share_post_images (post_id, storage_path, sort_order) values
  ('20000000-0000-0000-0000-000000000001', 'p/1.jpg', 0),
  ('20000000-0000-0000-0000-000000000001', 'p/2.jpg', 1),
  ('20000000-0000-0000-0000-000000000001', 'p/3.jpg', 2),
  ('20000000-0000-0000-0000-000000000001', 'p/4.jpg', 3);
select count(*) as expect_4 from share_post_images where post_id = '20000000-0000-0000-0000-000000000001';
insert into share_post_images (post_id, storage_path, sort_order) values
  ('20000000-0000-0000-0000-000000000001', 'p/5.jpg', 4);
rollback;

\echo '-- author cannot reserve their own post'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
update share_posts set status = 'reserved', reserved_by = auth.uid() where id = '20000000-0000-0000-0000-000000000001';
rollback;

\echo '-- AC7: teacher B reserves the post -> status flips to reserved'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
update share_posts set status = 'reserved', reserved_by = auth.uid() where id = '20000000-0000-0000-0000-000000000001';
select status as expect_reserved, reserved_by as expect_teacher_b from share_posts where id = '20000000-0000-0000-0000-000000000001';
rollback;

\echo '-- setup: commit teacher B''s reservation for the next tests'
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
update share_posts set status = 'reserved', reserved_by = auth.uid() where id = '20000000-0000-0000-0000-000000000001';
reset role;
reset request.jwt.claim.sub;

\echo '-- AC7: a third account (teacher C) tries to reserve the already-reserved post -> rejected'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000004';
update share_posts set status = 'reserved', reserved_by = auth.uid() where id = '20000000-0000-0000-0000-000000000001';
rollback;

\echo '-- AC8: comment while reserved -> rejected'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000004';
insert into share_comments (post_id, author_id, body) values ('20000000-0000-0000-0000-000000000001', auth.uid(), '댓글 시도');
rollback;

\echo '-- AC9: teacher A (author) completes a reserved post directly (skip cancel) -> allowed'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
update share_posts set status = 'completed' where id = '20000000-0000-0000-0000-000000000001';
select status as expect_completed, completed_at is not null as expect_true from share_posts where id = '20000000-0000-0000-0000-000000000001';
\echo '-- AC9: completed -> available is rejected'
update share_posts set status = 'available' where id = '20000000-0000-0000-0000-000000000001';
rollback;

\echo '-- AC10 setup: complete the post for real and check carbon total'
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
update share_posts set status = 'completed' where id = '20000000-0000-0000-0000-000000000001';
reset role;
reset request.jwt.claim.sub;

\echo '-- AC10: completed-only carbon sum for teacher A = 500'
select coalesce(sum(carbon_g), 0) as expect_500
from share_posts where author_id = '00000000-0000-0000-0000-000000000002' and status = 'completed';

\echo '-- AC9: cancel path on a fresh reservation (available -> reserved -> available)'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
insert into share_posts (id, author_id, title, description, school_level, category, item_type_id)
values ('20000000-0000-0000-0000-000000000002', auth.uid(), '책2', '책2 나눔', 'secondary', '국어', '10000000-0000-0000-0000-000000000001');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
update share_posts set status = 'reserved', reserved_by = auth.uid() where id = '20000000-0000-0000-0000-000000000002';
update share_posts set status = 'available' where id = '20000000-0000-0000-0000-000000000002';
select status as expect_available, reserved_by is null as expect_true from share_posts where id = '20000000-0000-0000-0000-000000000002';
rollback;

\echo '-- AC8: comment allowed again once available (post-cancel)'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
insert into share_posts (id, author_id, title, description, school_level, category, item_type_id)
values ('20000000-0000-0000-0000-000000000003', auth.uid(), '책3', '책3 나눔', 'secondary', '국어', '10000000-0000-0000-0000-000000000001');
insert into share_comments (post_id, author_id, body) values ('20000000-0000-0000-0000-000000000003', auth.uid(), '댓글 성공');
select count(*) as expect_1 from share_comments where post_id = '20000000-0000-0000-0000-000000000003';
rollback;
