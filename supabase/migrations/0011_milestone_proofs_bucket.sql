insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('milestone-proofs', 'milestone-proofs', false, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Path convention: <tender_id>/<milestone_id>/<uuid>-<filename>
create or replace function public.is_tender_participant(tid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_tender_client(tid) or exists (
    select 1 from public.tenders t
    where t.id = tid and t.awarded_bid_id is not null
      and public.has_bid_on_tender(tid)
      and exists (select 1 from public.bids b where b.id = t.awarded_bid_id and b.contractor_id = auth.uid())
  )
$$;

create policy milestone_proofs_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'milestone-proofs'
  and public.is_tender_participant(((storage.foldername(name))[1])::uuid)
);

create policy milestone_proofs_select on storage.objects for select to authenticated
using (
  bucket_id = 'milestone-proofs'
  and (public.is_admin() or public.is_tender_participant(((storage.foldername(name))[1])::uuid))
);
