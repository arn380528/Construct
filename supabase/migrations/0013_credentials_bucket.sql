-- Migration 0013: Credentials Bucket

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('credentials', 'credentials', false, 10485760,
        array['image/jpeg','image/png','application/pdf'])
on conflict (id) do nothing;

-- Path convention: <contractor_id>/<uuid>-<filename>
create policy credentials_files_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'credentials'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy credentials_files_select on storage.objects for select to authenticated
using (
  bucket_id = 'credentials'
  and (public.is_admin() or (storage.foldername(name))[1] = auth.uid()::text)
);

create policy credentials_files_delete on storage.objects for delete to authenticated
using (
  bucket_id = 'credentials'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1 from public.credentials c
    where c.file_path = name and c.contractor_id = auth.uid() and c.status = 'pending'
  )
);
