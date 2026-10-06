-- Simulated top-up: credits the caller's own wallet out of nowhere. No counterparty debit.
create or replace function public.add_funds(p_amount numeric) returns void
language plpgsql security definer set search_path = public as $$
declare v_wallet_id uuid;
begin
  if p_amount <= 0 then raise exception 'Amount must be positive'; end if;
  select id into v_wallet_id from public.wallets where user_id = auth.uid();
  if v_wallet_id is null then raise exception 'Wallet not found'; end if;

  insert into public.ledger_entries (wallet_id, entry_type, amount, group_id, note)
  values (v_wallet_id, 'deposit', p_amount, gen_random_uuid(), 'Simulated top-up');
end;
$$;

-- Fund the next pending milestone (enforces in-order funding).
create or replace function public.fund_milestone(p_milestone_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_tender_id uuid; v_client_id uuid; v_amount numeric; v_status public.milestone_status;
  v_seq int; v_min_unfunded_seq int;
  v_client_wallet uuid; v_escrow_wallet uuid; v_balance numeric; v_group uuid := gen_random_uuid();
begin
  select m.tender_id, m.amount, m.status, m.seq, t.client_id
    into v_tender_id, v_amount, v_status, v_seq, v_client_id
  from public.milestones m join public.tenders t on t.id = m.tender_id
  where m.id = p_milestone_id
  for update of m;

  if v_tender_id is null then raise exception 'Milestone not found'; end if;
  if auth.uid() <> v_client_id then raise exception 'Not authorized to fund this milestone'; end if;
  if v_status <> 'pending' then raise exception 'Milestone is not pending (status: %)', v_status; end if;
  if v_amount is null or v_amount <= 0 then raise exception 'Milestone has no valid amount set'; end if;

  select min(seq) into v_min_unfunded_seq from public.milestones
    where tender_id = v_tender_id and status = 'pending';
  if v_seq <> v_min_unfunded_seq then
    raise exception 'Milestones must be funded in order (seq % is not next)', v_seq;
  end if;

  select id into v_client_wallet from public.wallets where user_id = v_client_id;
  select id into v_escrow_wallet from public.wallets where kind = 'escrow';

  select coalesce(sum(amount),0) into v_balance from public.ledger_entries where wallet_id = v_client_wallet;
  if v_balance < v_amount then raise exception 'Insufficient wallet balance to fund this milestone'; end if;

  insert into public.ledger_entries (wallet_id, milestone_id, entry_type, amount, group_id, note) values
    (v_client_wallet, p_milestone_id, 'escrow_hold', -v_amount, v_group, 'Funded into escrow'),
    (v_escrow_wallet,  p_milestone_id, 'escrow_hold',  v_amount, v_group, 'Held for milestone');

  update public.milestones set status = 'funded' where id = p_milestone_id;
end;
$$;

-- Contractor submits proof (photo paths already uploaded to storage by the app layer first).
create or replace function public.submit_milestone_proof(p_milestone_id uuid, p_proof_paths text[]) returns void
language plpgsql security definer set search_path = public as $$
declare v_tender_id uuid; v_status public.milestone_status; v_contractor_id uuid;
begin
  select m.tender_id, m.status into v_tender_id, v_status from public.milestones m where m.id = p_milestone_id for update;
  if v_tender_id is null then raise exception 'Milestone not found'; end if;

  select b.contractor_id into v_contractor_id
  from public.tenders t join public.bids b on b.id = t.awarded_bid_id
  where t.id = v_tender_id;

  if auth.uid() <> v_contractor_id then raise exception 'Not authorized to submit proof for this milestone'; end if;
  if v_status not in ('funded') then raise exception 'Milestone is not awaiting submission (status: %)', v_status; end if;
  if array_length(p_proof_paths, 1) is null then raise exception 'At least one proof file is required'; end if;

  update public.milestones
    set status = 'submitted', proof_paths = p_proof_paths, submitted_at = now(), rejection_reason = null
  where id = p_milestone_id;
end;
$$;

-- Client approves: releases escrow to the contractor.
create or replace function public.approve_milestone(p_milestone_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_tender_id uuid; v_client_id uuid; v_amount numeric; v_status public.milestone_status;
  v_contractor_id uuid; v_escrow_wallet uuid; v_contractor_wallet uuid; v_group uuid := gen_random_uuid();
  v_all_released boolean;
begin
  select m.tender_id, m.amount, m.status, t.client_id
    into v_tender_id, v_amount, v_status, v_client_id
  from public.milestones m join public.tenders t on t.id = m.tender_id
  where m.id = p_milestone_id for update of m;

  if v_tender_id is null then raise exception 'Milestone not found'; end if;
  if auth.uid() <> v_client_id then raise exception 'Not authorized to approve this milestone'; end if;
  if v_status <> 'submitted' then raise exception 'Milestone is not awaiting approval (status: %)', v_status; end if;

  select b.contractor_id into v_contractor_id
  from public.tenders t join public.bids b on b.id = t.awarded_bid_id
  where t.id = v_tender_id;

  select id into v_escrow_wallet from public.wallets where kind = 'escrow';
  select id into v_contractor_wallet from public.wallets where user_id = v_contractor_id;

  insert into public.ledger_entries (wallet_id, milestone_id, entry_type, amount, group_id, note) values
    (v_escrow_wallet,     p_milestone_id, 'release', -v_amount, v_group, 'Released from escrow'),
    (v_contractor_wallet, p_milestone_id, 'release',  v_amount, v_group, 'Milestone payment received');

  update public.milestones set status = 'released', approved_at = now(), released_at = now()
  where id = p_milestone_id;

  select not exists (select 1 from public.milestones where tender_id = v_tender_id and status <> 'released')
    into v_all_released;
  if v_all_released then
    update public.tenders set status = 'completed' where id = v_tender_id;
  end if;
end;
$$;

-- Client rejects: back to 'funded' for resubmission, money stays in escrow.
create or replace function public.reject_milestone(p_milestone_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare v_tender_id uuid; v_client_id uuid; v_status public.milestone_status;
begin
  select m.tender_id, m.status, t.client_id into v_tender_id, v_status, v_client_id
  from public.milestones m join public.tenders t on t.id = m.tender_id
  where m.id = p_milestone_id for update of m;

  if v_tender_id is null then raise exception 'Milestone not found'; end if;
  if auth.uid() <> v_client_id then raise exception 'Not authorized to reject this milestone'; end if;
  if v_status <> 'submitted' then raise exception 'Milestone is not awaiting approval (status: %)', v_status; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'A rejection reason is required'; end if;

  update public.milestones set status = 'funded', rejection_reason = p_reason where id = p_milestone_id;
end;
$$;

revoke all on function public.add_funds(numeric) from public;
revoke all on function public.fund_milestone(uuid) from public;
revoke all on function public.submit_milestone_proof(uuid, text[]) from public;
revoke all on function public.approve_milestone(uuid) from public;
revoke all on function public.reject_milestone(uuid, text) from public;
grant execute on function public.add_funds(numeric) to authenticated;
grant execute on function public.fund_milestone(uuid) to authenticated;
grant execute on function public.submit_milestone_proof(uuid, text[]) to authenticated;
grant execute on function public.approve_milestone(uuid) to authenticated;
grant execute on function public.reject_milestone(uuid, text) to authenticated;
