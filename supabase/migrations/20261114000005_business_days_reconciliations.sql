-- 0005 · F006 business_days + reconciliations, and the business_date foreign keys
-- Sources: dailyreconciliationlock technical-spec §4.2 / §4.4 (BR-001..005);
-- gap-clarification B1, B2, B24, B27.

-- One row per business day, pre-created by seed (B2). The current business date
-- is the latest 未締め day (B1). Lock is one-way: 未締め → 締め済み (BR-005, B24).
create table public.business_days (
  date      date primary key,
  status    text not null default '未締め' check (status in ('未締め', '締め済み')),
  locked_by uuid references public.profiles (id),
  locked_at timestamptz,
  constraint business_days_lock_fields_match_status check (
    (status = '未締め' and locked_by is null and locked_at is null)
    or (status = '締め済み' and locked_by is not null and locked_at is not null))
);

comment on table public.business_days is
  'F006 business days. status written only by lock_business_day (SECURITY DEFINER, ROLE-005).';

-- One immutable row per build; the latest version is the current sheet (B27).
-- Only checked_by / checked_at / note are written once, on confirm (A3).
create table public.reconciliations (
  id            uuid primary key default gen_random_uuid(),
  business_date date not null references public.business_days (date),
  version       integer not null check (version >= 1),
  status        text not null default '暫定' check (status in ('暫定')),
  diff_count    integer not null default 0 check (diff_count >= 0),
  lines         jsonb not null default '[]'::jsonb check (jsonb_typeof(lines) = 'array'),
  checked_by    uuid references public.profiles (id),
  checked_at    timestamptz,
  note          text check (note is null or char_length(note) <= 500),
  created_by    uuid not null references public.profiles (id),
  created_at    timestamptz not null default now(),
  constraint reconciliations_version_per_day unique (business_date, version),
  constraint reconciliations_check_fields_together check ((checked_by is null) = (checked_at is null))
);

comment on table public.reconciliations is
  'F006 reconciliation sheets. Written only by build_reconciliation / confirm_reconciliation.';

-- B2: a lot or trade can only belong to a business day that exists.
-- (FK checks take FOR KEY SHARE on the day row, which lock_business_day's
-- FOR UPDATE already serialises with — same order as close_trade's FOR SHARE.)
alter table public.lots
  add constraint lots_business_date_fkey
  foreign key (business_date) references public.business_days (date);

alter table public.trades
  add constraint trades_business_date_fkey
  foreign key (business_date) references public.business_days (date);
