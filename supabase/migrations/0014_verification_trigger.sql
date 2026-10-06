-- Migration 0014: Verification Trigger and RPC

create or replace function public.recompute_contractor_verified(p_contractor_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set is_verified = exists (
    select 1 from public.credentials
    where contractor_id = p_contractor_id
      and status = 'approved'
      and type in ('license', 'insurance')
  )
  where id = p_contractor_id;
end;
$$;

create or replace function public.credentials_after_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status <> old.status and new.status in ('approved','rejected') then
    perform public.recompute_contractor_verified(new.contractor_id);
  end if;
  return new;
end;
$$;

create trigger credentials_after_review
  after update on public.credentials
  for each row execute function public.credentials_after_review();

-- Admin credential-review RPC
create or replace function public.review_credential(
  p_credential_id uuid, p_approve boolean, p_rejection_reason text default null
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can review credentials'; end if;
  if not p_approve and coalesce(trim(p_rejection_reason), '') = '' then
    raise exception 'A rejection reason is required';
  end if;

  update public.credentials set
    status = case when p_approve then 'approved' else 'rejected' end,
    rejection_reason = case when p_approve then null else p_rejection_reason end,
    reviewed_by = auth.uid(), reviewed_at = now()
  where id = p_credential_id and status = 'pending';

  if not found then raise exception 'Credential is not pending review'; end if;
end;
$$;

revoke all on function public.review_credential(uuid, boolean, text) from public;
grant execute on function public.review_credential(uuid, boolean, text) to authenticated;

-- Narrow the Week 1 blanket admin UPDATE policy on credentials to go through this function only.
drop policy if exists credentials_admin_update on public.credentials;
