-- 0004 · F004 trades, F005 deliveries + delivery_records
-- Sources: tradeexecution technical-spec §4.2 / §5.2, deliverytracking technical-spec
-- §4.2 / §4.4; gap-clarification B3-B7, B10-B12.
-- trades.business_date gets its FK to business_days in 0005.

-- Global sequence for trades.trade_code (unique, sequence-issued; close_trade in P5 uses it).
create sequence public.trade_code_seq;

-- One row per closed trade (相対 or せり). Only 確定 exists in this scope (§5.2).
create table public.trades (
  id                   uuid primary key default gen_random_uuid(),
  trade_code           text not null unique,
  business_date        date not null,
  lot_id               uuid not null references public.lots (id),
  kind                 text not null check (kind in ('相対', 'せり')),
  buyer_participant_id uuid not null references public.participants (id),
  qty                  numeric(12, 1) not null check (qty > 0),
  unit_price           integer not null check (unit_price > 0),
  result_time          timestamptz not null,
  status               text not null default '確定' check (status in ('確定')),
  closed_by            uuid not null references public.profiles (id)
);

create index trades_business_date_idx on public.trades (business_date);
create index trades_lot_id_idx on public.trades (lot_id);

comment on table public.trades is
  'F004 trades. Written only by close_trade (SECURITY DEFINER, has_role ROLE-003).';

-- One delivery per trade, created 待機中 by close_trade in the same transaction (INT-001).
-- delivered_qty = sum(delivery_records.qty) <= trades.qty (BR-001; enforced by the RPC).
create table public.deliveries (
  id            uuid primary key default gen_random_uuid(),
  trade_id      uuid not null unique references public.trades (id),
  status        text not null default '待機中' check (status in ('待機中', '引渡し中', '完了')),
  delivered_qty numeric(12, 1) not null default 0 check (delivered_qty >= 0)
);

comment on table public.deliveries is
  'F005 deliveries. Created by close_trade; updated only by start_delivery / record_delivery_piece.';

-- Partial deliveries; append-only (no update/delete path in the prototype).
create table public.delivery_records (
  id          uuid primary key default gen_random_uuid(),
  delivery_id uuid not null references public.deliveries (id),
  qty         numeric(12, 1) not null check (qty > 0),
  recorded_at timestamptz not null default now(),
  recorded_by uuid not null references public.profiles (id)
);

create index delivery_records_delivery_id_idx on public.delivery_records (delivery_id);

comment on table public.delivery_records is
  'F005 delivery pieces. Written only by record_delivery_piece (SECURITY DEFINER, has_role ROLE-004).';
