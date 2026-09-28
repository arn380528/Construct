alter table public.profiles       enable row level security;
alter table public.categories     enable row level security;
alter table public.rate_table     enable row level security;
alter table public.credentials    enable row level security;
alter table public.tenders        enable row level security;
alter table public.estimates      enable row level security;
alter table public.bids           enable row level security;
alter table public.messages       enable row level security;
alter table public.agreements     enable row level security;
alter table public.milestones     enable row level security;
alter table public.wallets        enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.reviews        enable row level security;

-- profiles: readable by any signed-in user (no phone/email stored here); edit own row only
create policy profiles_select on public.profiles for select to authenticated using (true);
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_update_admin on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- (no INSERT policy: rows are created only by the handle_new_user trigger)

-- categories & rate_table
create policy categories_select on public.categories for select to anon, authenticated
  using (is_active or public.is_admin());
create policy categories_admin_write on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy rate_table_select on public.rate_table for select to authenticated using (true);
create policy rate_table_admin_write on public.rate_table for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- credentials: contractor manages own pending docs; admin reviews all
create policy credentials_select on public.credentials for select to authenticated
  using (contractor_id = auth.uid() or public.is_admin());
create policy credentials_insert on public.credentials for insert to authenticated
  with check (contractor_id = auth.uid() and public.get_my_role() = 'contractor' and status = 'pending');
create policy credentials_delete on public.credentials for delete to authenticated
  using (contractor_id = auth.uid() and status = 'pending');
create policy credentials_admin_update on public.credentials for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- tenders
create policy tenders_select on public.tenders for select to authenticated using (
  client_id = auth.uid()
  or public.is_admin()
  or (public.get_my_role() = 'contractor' and (status = 'published' or public.has_bid_on_tender(id)))
);
create policy tenders_insert on public.tenders for insert to authenticated
  with check (client_id = auth.uid() and public.get_my_role() = 'client');
create policy tenders_update on public.tenders for update to authenticated
  using (client_id = auth.uid()) with check (client_id = auth.uid());
create policy tenders_delete on public.tenders for delete to authenticated
  using (client_id = auth.uid() and status = 'draft');

-- estimates
create policy estimates_select on public.estimates for select to authenticated using (
  public.is_tender_client(tender_id) or public.is_admin()
  or (public.get_my_role() = 'contractor'
      and (public.tender_is_published(tender_id) or public.has_bid_on_tender(tender_id)))
);
create policy estimates_write on public.estimates for all to authenticated
  using (public.is_tender_client(tender_id)) with check (public.is_tender_client(tender_id));

-- bids
create policy bids_select on public.bids for select to authenticated
  using (contractor_id = auth.uid() or public.is_tender_client(tender_id) or public.is_admin());
create policy bids_insert on public.bids for insert to authenticated
  with check (contractor_id = auth.uid() and public.get_my_role() = 'contractor'
              and public.tender_is_published(tender_id));
create policy bids_update on public.bids for update to authenticated
  using (contractor_id = auth.uid() or public.is_tender_client(tender_id))
  with check (contractor_id = auth.uid() or public.is_tender_client(tender_id));
-- NOTE: Week 4 must move "select/award a bid" into a SECURITY DEFINER function to tighten this.

-- messages: only the two parties of a bid (admin can read for disputes)
create policy messages_select on public.messages for select to authenticated
  using (public.is_bid_participant(bid_id) or public.is_admin());
create policy messages_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_bid_participant(bid_id));

-- agreements
create policy agreements_select on public.agreements for select to authenticated
  using (public.is_bid_participant(bid_id) or public.is_admin());
create policy agreements_insert on public.agreements for insert to authenticated
  with check (public.is_tender_client(tender_id));
create policy agreements_update on public.agreements for update to authenticated
  using (public.is_bid_participant(bid_id)) with check (public.is_bid_participant(bid_id));
-- NOTE: Week 5 should route the "accept" action through a function.

-- milestones: client edits only while the tender is a draft; later transitions via functions (Week 6)
create policy milestones_select on public.milestones for select to authenticated using (
  public.is_tender_client(tender_id) or public.is_admin()
  or (public.get_my_role() = 'contractor'
      and (public.tender_is_published(tender_id) or public.has_bid_on_tender(tender_id)))
);
create policy milestones_client_write on public.milestones for all to authenticated
  using (public.is_tender_client(tender_id) and public.tender_is_draft(tender_id))
  with check (public.is_tender_client(tender_id) and public.tender_is_draft(tender_id));

-- wallets & ledger: read-only for users. ALL writes go through server code / functions (Week 6).
create policy wallets_select on public.wallets for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy ledger_select on public.ledger_entries for select to authenticated using (
  public.is_admin() or wallet_id in (select id from public.wallets where user_id = auth.uid())
);

-- reviews
create policy reviews_select on public.reviews for select to authenticated using (true);
create policy reviews_insert on public.reviews for insert to authenticated
  with check (reviewer_id = auth.uid());
