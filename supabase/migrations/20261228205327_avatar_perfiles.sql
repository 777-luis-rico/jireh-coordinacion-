alter table public.perfiles
add column avatar_path text null;

grant update (avatar_path) on public.perfiles to authenticated;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'coordinator-avatars',
  'coordinator-avatars',
  false,
  5242880,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'image/gif',
    'image/heic',
    'image/heif',
    'image/heic-sequence',
    'image/heif-sequence'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy coordinator_avatars_select_own
on storage.objects for select to authenticated
using (
  bucket_id = 'coordinator-avatars'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy coordinator_avatars_insert_own
on storage.objects for insert to authenticated
with check (
  bucket_id = 'coordinator-avatars'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy coordinator_avatars_update_own
on storage.objects for update to authenticated
using (
  bucket_id = 'coordinator-avatars'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
)
with check (
  bucket_id = 'coordinator-avatars'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);

create policy coordinator_avatars_delete_own
on storage.objects for delete to authenticated
using (
  bucket_id = 'coordinator-avatars'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
