-- ============ ENUMS ============
create type public.user_role as enum ('client','contractor','admin');
create type public.credential_type as enum ('license','id_proof','insurance','other');
create type public.review_status as enum ('pending','approved','rejected');
create type public.tender_status as enum ('draft','published','awarded','in_progress','completed','cancelled');
create type public.bid_status as enum ('submitted','accepted','rejected','withdrawn');
create type public.agreement_status as enum ('draft','pending_acceptance','active','cancelled');
create type public.milestone_status as enum ('pending','funded','submitted','approved','rejected','released');
create type public.wallet_kind as enum ('user','escrow');
create type public.ledger_entry_type as enum ('deposit','escrow_hold','release','refund');

-- ============ TABLES ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'client',
  full_name text not null default '',
  company_name text,
  city text,
  bio text,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  icon text,
  form_schema jsonb not null default '{}'::jsonb,   -- filled in Week 2
  is_active boolean not null default true,
  sort_order int not null default 0
);

create table public.rate_table (                      -- seeded in Week 3
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  item_name text not null,
  unit text not null,
  rate_min numeric(12,2) not null,
  rate_max numeric(12,2) not null,
  city text not null default 'Nagpur',
  notes text,
  updated_at timestamptz not null default now(),
  check (rate_max >= rate_min)
);

create table public.credentials (
  id uuid primary key default gen_random_uuid(),
  contractor_id uuid not null references public.profiles(id) on delete cascade,
  type public.credential_type not null,
  file_path text not null,
  status public.review_status not null default 'pending',
  rejection_reason text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.tenders (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid not null references public.categories(id),
  title text not null default '',
  description text,
  details jsonb not null default '{}'::jsonb,
  city text,
  area text,
  budget_min numeric(14,2),
  budget_max numeric(14,2),
  desired_start date,
  photos text[] not null default '{}',
  status public.tender_status not null default 'draft',
  awarded_bid_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.estimates (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid not null references public.tenders(id) on delete cascade,
  chat_transcript jsonb not null default '[]'::jsonb,
  line_items jsonb not null default '[]'::jsonb,
  assumptions jsonb not null default '[]'::jsonb,
  milestones jsonb not null default '[]'::jsonb,
  total_min numeric(14,2),
  total_max numeric(14,2),
  duration_days int,
  created_at timestamptz not null default now()
);

create table public.bids (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid not null references public.tenders(id) on delete cascade,
  contractor_id uuid not null references public.profiles(id) on delete cascade,
  price numeric(14,2) not null check (price > 0),
  timeline_days int not null check (timeline_days > 0),
  note text,
  proposed_milestones jsonb not null default '[]'::jsonb,
  status public.bid_status not null default 'submitted',
  created_at timestamptz not null default now(),
  unique (tender_id, contractor_id)
);

alter table public.tenders
  add constraint tenders_awarded_bid_fk
  foreign key (awarded_bid_id) references public.bids(id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  bid_id uuid not null references public.bids(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '',
  attachment_path text,
  created_at timestamptz not null default now()
);

create table public.agreements (
  id uuid primary key default gen_random_uuid(),
  bid_id uuid not null unique references public.bids(id) on delete cascade,
  tender_id uuid not null references public.tenders(id) on delete cascade,
  work_terms text not null default '',
  finance_terms text not null default '',
  total_amount numeric(14,2),
  status public.agreement_status not null default 'draft',
  client_accepted_at timestamptz,
  client_accepted_name text,
  contractor_accepted_at timestamptz,
  contractor_accepted_name text,
  pdf_path text,
  created_at timestamptz not null default now()
);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid not null references public.tenders(id) on delete cascade,
  agreement_id uuid references public.agreements(id) on delete set null,
  seq int not null,
  title text not null,
  description text,
  percentage numeric(5,2) not null check (percentage > 0 and percentage <= 100),
  amount numeric(14,2),
  status public.milestone_status not null default 'pending',
  proof_paths text[] not null default '{}',
  rejection_reason text,
  submitted_at timestamptz,
  approved_at timestamptz,
  released_at timestamptz,
  created_at timestamptz not null default now(),
  unique (tender_id, seq)
);

create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles(id) on delete cascade,
  kind public.wallet_kind not null default 'user',
  created_at timestamptz not null default now(),
  check ((kind = 'escrow' and user_id is null) or (kind = 'user' and user_id is not null))
);

create table public.ledger_entries (                  -- append-only; balances are always computed
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallets(id),
  milestone_id uuid references public.milestones(id),
  entry_type public.ledger_entry_type not null,
  amount numeric(14,2) not null check (amount <> 0), -- signed: +credit / -debit
  group_id uuid not null,                            -- pairs the two sides of one transfer
  note text,
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid not null references public.tenders(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (tender_id, reviewer_id)
);

-- ============ VIEW ============
create view public.wallet_balances with (security_invoker = true) as
  select w.id as wallet_id, coalesce(sum(l.amount), 0) as balance
  from public.wallets w
  left join public.ledger_entries l on l.wallet_id = w.id
  group by w.id;

-- ============ INDEXES ============
create index on public.tenders (client_id);
create index on public.tenders (status, category_id);
create index on public.bids (tender_id);
create index on public.bids (contractor_id);
create index on public.messages (bid_id, created_at);
create index on public.milestones (tender_id, seq);
create index on public.ledger_entries (wallet_id);
create index on public.credentials (contractor_id, status);
create index on public.rate_table (category_id);

-- ============ ESCROW WALLET (one row) ============
insert into public.wallets (kind)
select 'escrow' where not exists (select 1 from public.wallets where kind = 'escrow');
