-- updated_at helper
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger tenders_updated_at before update on public.tenders
  for each row execute function public.set_updated_at();

-- ===== RLS helper functions (SECURITY DEFINER avoids recursive policies) =====
create or replace function public.get_my_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

create or replace function public.is_tender_client(tid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tenders where id = tid and client_id = auth.uid())
$$;

create or replace function public.has_bid_on_tender(tid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bids where tender_id = tid and contractor_id = auth.uid())
$$;

create or replace function public.tender_is_published(tid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tenders where id = tid and status = 'published')
$$;

create or replace function public.tender_is_draft(tid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tenders where id = tid and status = 'draft')
$$;

create or replace function public.is_bid_participant(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.bids b join public.tenders t on t.id = b.tender_id
    where b.id = bid and (b.contractor_id = auth.uid() or t.client_id = auth.uid())
  )
$$;

-- ===== New user -> profile + wallet. Role comes from signup metadata, admin can NEVER be self-assigned =====
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  requested_role text := new.raw_user_meta_data->>'role';
  final_role public.user_role;
begin
  final_role := case when requested_role = 'contractor'
                     then 'contractor'::public.user_role
                     else 'client'::public.user_role end;

  insert into public.profiles (id, role, full_name, city, company_name)
  values (
    new.id, final_role,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'city',
    new.raw_user_meta_data->>'company_name'
  );

  insert into public.wallets (user_id, kind) values (new.id, 'user');
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== Users cannot change their own role or verified flag =====
create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() is null for SQL editor / service-role calls, which are trusted
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role
       or new.is_verified is distinct from old.is_verified then
      raise exception 'Not allowed to change role or verification status';
    end if;
  end if;
  return new;
end; $$;

create trigger guard_profile_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();
