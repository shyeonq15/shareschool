\set ON_ERROR_STOP off
\pset pager off

\echo '-- teacher A uploads to their own folder -> allowed'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
insert into storage.objects (bucket_id, name) values
  ('share-images', '00000000-0000-0000-0000-000000000002/post1/a.jpg');
select count(*) as expect_1 from storage.objects;
rollback;

\echo '-- teacher A tries to upload into teacher B''s folder -> rejected'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
insert into storage.objects (bucket_id, name) values
  ('share-images', '00000000-0000-0000-0000-000000000003/post1/a.jpg');
rollback;

\echo '-- pending user cannot read share-images objects'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
insert into storage.objects (bucket_id, name) values
  ('share-images', '00000000-0000-0000-0000-000000000002/post1/a.jpg');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000005';
select count(*) as expect_0 from storage.objects where bucket_id = 'share-images';
rollback;
