-- 0003 · F003 masters (seed-only), lots, appraisals
-- Sources: lotintakeappraisal technical-spec §4.2 (Key Entities, CHECKs),
-- §4.4 BR-004, §4.6 LOT_CODE_FORMAT; gap-clarification A1, B6, B22, B23, C2.
-- lots.business_date gets its FK to business_days in 0005 (table created there).

-- Masters: filled by seed.sql only, no screens (FR-001).
create table public.items (
  id   uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null
);

create table public.package_types (
  id   uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null
);

-- case = whole numbers, kg = one decimal place (BR-001).
create table public.units (
  code           text primary key,
  name           text not null,
  decimal_places smallint not null check (decimal_places in (0, 1))
);

-- 記録候補 (B22): seed 上 / 良 / 並 / 要注意 / 不適.
create table public.record_candidates (
  code       text primary key,
  label      text not null,
  sort_order integer not null unique
);

-- Global sequence for lot_code = L{YYMMDD}-{seq4} (LOT_CODE_FORMAT); create_lot (P4) uses it.
create sequence public.lot_code_seq;

-- State machine 受付 → 下見済 → 確定 (SM-001, A1: no 公開).
-- available_qty = initial_qty - sum(closed trade qty) (BR-004); only RPCs write it.
create table public.lots (
  id              uuid primary key default gen_random_uuid(),
  lot_code        text not null unique,
  business_date   date not null,
  wholesaler_id   uuid not null references public.participants (id),
  shipper         text not null check (char_length(shipper) between 1 and 100),
  item_id         uuid not null references public.items (id),
  package_type_id uuid not null references public.package_types (id),
  unit            text not null references public.units (code),
  initial_qty     numeric(12, 1) not null check (initial_qty > 0),
  available_qty   numeric(12, 1) not null,
  status          text not null default '受付' check (status in ('受付', '下見済', '確定')),
  created_by      uuid not null references public.profiles (id),
  created_at      timestamptz not null default now(),
  constraint lots_available_within_initial check (available_qty >= 0 and available_qty <= initial_qty),
  -- BR-001: a case lot holds whole cases only (kg precision comes from numeric(12,1)).
  constraint lots_case_qty_is_integer check (
    unit <> 'case' or (initial_qty = trunc(initial_qty) and available_qty = trunc(available_qty)))
);

create index lots_business_date_idx on public.lots (business_date);

comment on table public.lots is
  'F003 lots. INSERT only via create_lot, UPDATE only via record_appraisal / close_trade (A3, C2).';

-- Immutable appraisal history; the newest row is the current result (BR-007, BR-008).
create table public.appraisals (
  id           uuid primary key default gen_random_uuid(),
  lot_id       uuid not null references public.lots (id),
  result_code  text not null references public.record_candidates (code),
  note         text check (note is null or char_length(note) <= 500),
  appraised_by uuid not null references public.profiles (id),
  appraised_at timestamptz not null default now()
);

create index appraisals_lot_id_appraised_at_idx on public.appraisals (lot_id, appraised_at desc);

comment on table public.appraisals is
  'F003 appraisals. Append-only, written only by record_appraisal (SECURITY DEFINER).';
