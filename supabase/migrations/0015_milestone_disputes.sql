-- Migration 0015: Milestone Disputes

alter table public.milestones
  add column disputed boolean not null default false,
  add column dispute_reason text,
  add column dispute_raised_by uuid references public.profiles(id),
  add column dispute_raised_at timestamptz,
  add column dispute_resolution text,
  add column dispute_resolved_by uuid references public.profiles(id),
  add column dispute_resolved_at timestamptz;

create or replace function public.raise_dispute(p_milestone_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare v_tender_id uuid;
begin
  select tender_id into v_tender_id from public.milestones where id = p_milestone_id;
  if v_tender_id is null then raise exception 'Milestone not found'; end if;
  if not public.is_tender_participant(v_tender_id) then
    raise exception 'Not authorized to dispute this milestone';
  end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'A reason is required'; end if;

  update public.milestones set
    disputed = true, dispute_reason = p_reason,
    dispute_raised_by = auth.uid(), dispute_raised_at = now(),
    dispute_resolution = null, dispute_resolved_by = null, dispute_resolved_at = null
  where id = p_milestone_id;
end;
$$;

create or replace function public.resolve_dispute(p_milestone_id uuid, p_resolution text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can resolve a dispute'; end if;
  if coalesce(trim(p_resolution), '') = '' then raise exception 'A resolution note is required'; end if;

  update public.milestones set
    disputed = false, dispute_resolution = p_resolution,
    dispute_resolved_by = auth.uid(), dispute_resolved_at = now()
  where id = p_milestone_id and disputed = true;

  if not found then raise exception 'Milestone is not currently disputed'; end if;
end;
$$;

revoke all on function public.raise_dispute(uuid, text) from public;
revoke all on function public.resolve_dispute(uuid, text) from public;
grant execute on function public.raise_dispute(uuid, text) to authenticated;
grant execute on function public.resolve_dispute(uuid, text) to authenticated;
