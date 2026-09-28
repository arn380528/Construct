-- Migration 0005: Storage bucket for tender photos

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tender-photos', 'tender-photos', false, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Path convention: <tender_id>/<uuid>-<safe-filename>
create policy tender_photos_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'tender-photos'
  and public.is_tender_client(((storage.foldername(name))[1])::uuid)
);

create policy tender_photos_select on storage.objects for select to authenticated
using (
  bucket_id = 'tender-photos' and (
    public.is_admin()
    or public.is_tender_client(((storage.foldername(name))[1])::uuid)
    or (public.get_my_role() = 'contractor' and (
         public.tender_is_published(((storage.foldername(name))[1])::uuid)
         or public.has_bid_on_tender(((storage.foldername(name))[1])::uuid)))
  )
);

create policy tender_photos_delete on storage.objects for delete to authenticated
using (
  bucket_id = 'tender-photos'
  and public.is_tender_client(((storage.foldername(name))[1])::uuid)
);
