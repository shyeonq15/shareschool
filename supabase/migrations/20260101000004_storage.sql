-- share-images bucket (Pre-Work step 2 says buckets are created manually,
-- but doing it here keeps `supabase db reset` reproducible) + RLS on
-- storage.objects. Path convention enforced by the policy below:
-- "<author_id>/<share_post id>/<filename>".
insert into storage.buckets (id, name, public)
values ('share-images', 'share-images', false)
on conflict (id) do nothing;

create policy share_images_select on storage.objects
  for select to authenticated
  using (bucket_id = 'share-images' and is_approved());

create policy share_images_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'share-images'
    and is_approved()
    and (storage.foldername(name))[1] = auth.uid()::text
  );
