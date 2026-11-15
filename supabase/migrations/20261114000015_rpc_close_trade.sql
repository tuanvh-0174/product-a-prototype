-- 0015 · F004 write RPC close_trade (A2 相対 / A3 せり) and the buyer rule it shares with A1
-- Sources: tradeexecution technical-spec §3 (A1-A3), §4.4 (BR-001..005), §4.5 (ALG-001, INT-001,
-- INT-002); architecture §4; gap-clarification A1, A3, B1, B3-B7, B9, C2.
--
-- Same business-RPC contract as 0014 (see lib/api/map-db-error.ts):
--   * SECURITY DEFINER (0007 gives clients no INSERT/UPDATE on trades / lots / deliveries), empty
--     search_path, every object schema-qualified.
--   * has_role() is the FIRST statement: no session or wrong role → SQLSTATE 42501 → 403.
--   * Business errors: errcode P0001, message = an APP_ERROR_CODES key; `detail` is for the SQL
--     editor only (the UI text comes from the apiErrors catalog).
--   * The acting user is auth.uid() (closed_by), never an argument.
--   * EXECUTE revoked from public / anon, granted to authenticated only (0010).
-- The audit trigger of 0008 logs the trades / lots / deliveries rows written here (actor = auth.uid()).

-- BR-001 · the one definition of "may buy on day d" ------------------------------------
-- Buyer types only (卸売業者 never buys), effective status 有効 on d (participant_effective_status,
-- column form of 0012: 失効 once valid_to <= d, B5/B13) and already valid (valid_from <= d).
-- Pure function of its arguments; null anywhere → false (fails closed).
create or replace function public.is_eligible_buyer(
  p_type       text,
  p_status     text,
  p_valid_from date,
  p_valid_to   date,
  d            date
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    p_type in ('仲卸', '売買参加者', '買出人')
    and public.participant_effective_status(p_status, p_valid_to, d) = '有効'
    and p_valid_from <= d,
    false);
$$;

comment on function public.is_eligible_buyer(text, text, date, date, date) is
  'F004 BR-001: buyer type (仲卸 / 売買参加者 / 買出人), effective status 有効 on d and valid_from <= d. Shared by close_trade and eligible_buyers.';

revoke all on function public.is_eligible_buyer(text, text, date, date, date) from public, anon;
grant execute on function public.is_eligible_buyer(text, text, date, date, date) to authenticated, service_role;

-- A1 · the buyer options of the trade forms on day d ------------------------------------
-- SECURITY INVOKER: runs under the caller's participants RLS and column grants (only granted
-- columns are read, never the whole row), so it reveals nothing the caller could not select.
create or replace function public.eligible_buyers(p_date date)
returns table (id uuid, code text, name text, type text)
language sql
stable
security invoker
set search_path = ''
as $$
  select p.id, p.code, p.name, p.type
  from public.participants p
  where public.is_eligible_buyer(p.type, p.status, p.valid_from, p.valid_to, p_date)
  order by p.code;
$$;

comment on function public.eligible_buyers(date) is
  'F004 A1: participants that may buy on p_date (is_eligible_buyer), sorted by code. Runs as the caller (RLS applies).';

revoke all on function public.eligible_buyers(date) from public, anon;
grant execute on function public.eligible_buyers(date) to authenticated;

-- A2 / A3 · close_trade (ALG-001) ----------------------------------------------------------
-- Check order (role → day lock → state → eligibility → qty), one transaction:
--   BR-003 / DEC-001 the business_days row of p_business_date is read FOR SHARE first:
--          no row → NO_BUSINESS_DAY (422), 締め済み → DAY_LOCKED (409). lock_business_day (P6)
--          takes FOR UPDATE on the same row, so a lock and a trade serialise (INT-002).
--   input  kind ∈ 相対/せり, unit_price > 0, qty > 0 → VALIDATION_FAILED (422).
--   BR-005 せり only: result_time not after now() and on the JST calendar date of the business
--          day → else VALIDATION_FAILED (422). 相対: result_time = now() (p_result_time ignored).
--   BR-002 the lot row is locked FOR UPDATE; it must exist, be 下見済 and belong to
--          p_business_date → else LOT_NOT_TRADABLE (422).
--   BR-001 buyer must pass is_eligible_buyer on p_business_date → else BUYER_NOT_ELIGIBLE (422).
--   BR-002 qty has the precision of the lot's unit (VALIDATION_FAILED) and qty <= available_qty
--          (QTY_EXCEEDS_AVAILABLE, 422). Checked under the lot lock, so two concurrent trades
--          never oversell: the second one sees the decremented quantity.
--   BR-004 insert trades (確定, trade_code from trade_code_seq, closed_by = auth.uid()), decrement
--          available_qty (0 → lot 確定, A1/B6), insert deliveries 待機中 (INT-001). Any error rolls
--          the whole call back.
-- trade_code = T{YYMMDD of business_date}-{global sequence, at least 4 digits} (seed format).
create or replace function public.close_trade(
  p_kind          text,
  p_business_date date,
  p_lot_id        uuid,
  p_buyer_id      uuid,
  p_qty           numeric,
  p_unit_price    integer,
  p_result_time   timestamptz default null
)
returns table (
  id            uuid,
  trade_code    text,
  result_time   timestamptz,
  available_qty numeric,
  lot_status    text,
  delivery_id   uuid
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_day_status  text;
  v_result_time timestamptz;
  v_lot_status  text;
  v_lot_day     date;
  v_unit        text;
  v_available   numeric;
  v_decimals    smallint;
  v_type        text;
  v_status      text;
  v_valid_from  date;
  v_valid_to    date;
  v_seq         text;
  v_code        text;
  v_trade_id    uuid;
  v_delivery_id uuid;
begin
  if not public.has_role(array['ROLE-003']) then
    raise exception using errcode = '42501', message = 'close_trade: ROLE-003 required (FR-601)';
  end if;

  select bd.status into v_day_status
  from public.business_days bd
  where bd.date = p_business_date
  for share;
  if not found then
    raise exception using errcode = 'P0001', message = 'NO_BUSINESS_DAY', detail = 'no business_days row for this date (B2)';
  end if;
  if v_day_status = '締め済み' then
    raise exception using errcode = 'P0001', message = 'DAY_LOCKED', detail = 'business day is 締め済み (BR-003)';
  end if;

  if p_kind is null or p_kind not in ('相対', 'せり') then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED', detail = 'kind: 相対 or せり';
  end if;
  if p_unit_price is null or p_unit_price <= 0 then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED', detail = 'unit_price: integer yen > 0';
  end if;
  if p_qty is null or p_qty <= 0 then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED', detail = 'qty: must be > 0';
  end if;

  if p_kind = 'せり' then
    if p_result_time is null
       or p_result_time > now()
       or (p_result_time at time zone 'Asia/Tokyo')::date <> p_business_date then
      raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED',
        detail = 'result_time: not after now and on the JST date of the business day (BR-005)';
    end if;
    v_result_time := p_result_time;
  else
    v_result_time := now();
  end if;

  select l.status, l.business_date, l.unit, l.available_qty
    into v_lot_status, v_lot_day, v_unit, v_available
  from public.lots l
  where l.id = p_lot_id
  for update;
  if not found or v_lot_status <> '下見済' or v_lot_day <> p_business_date then
    raise exception using errcode = 'P0001', message = 'LOT_NOT_TRADABLE',
      detail = 'lot must exist, be 下見済 and belong to the business day (BR-002, A1)';
  end if;

  select p.type, p.status, p.valid_from, p.valid_to
    into v_type, v_status, v_valid_from, v_valid_to
  from public.participants p
  where p.id = p_buyer_id;
  if not found or not public.is_eligible_buyer(v_type, v_status, v_valid_from, v_valid_to, p_business_date) then
    raise exception using errcode = 'P0001', message = 'BUYER_NOT_ELIGIBLE',
      detail = 'buyer must be 仲卸 / 売買参加者 / 買出人 and 有効 on the business day (BR-001)';
  end if;

  select u.decimal_places into v_decimals from public.units u where u.code = v_unit;
  if p_qty <> round(p_qty, v_decimals) then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED',
      detail = format('qty: at most %s decimal place(s) for unit %s', v_decimals, v_unit);
  end if;
  if p_qty > v_available then
    raise exception using errcode = 'P0001', message = 'QTY_EXCEEDS_AVAILABLE',
      detail = format('qty %s > available_qty %s (BR-002)', p_qty, v_available);
  end if;

  v_seq := nextval('public.trade_code_seq')::text;
  v_code := format('T%s-%s', to_char(p_business_date, 'YYMMDD'), lpad(v_seq, greatest(4, char_length(v_seq)), '0'));

  insert into public.trades (
    trade_code, business_date, lot_id, kind, buyer_participant_id, qty, unit_price, result_time, status, closed_by)
  values (
    v_code, p_business_date, p_lot_id, p_kind, p_buyer_id, p_qty, p_unit_price, v_result_time, '確定', auth.uid())
  returning trades.id into v_trade_id;

  update public.lots l
     set available_qty = l.available_qty - p_qty,
         status = case when l.available_qty - p_qty = 0 then '確定' else l.status end
   where l.id = p_lot_id
  returning l.available_qty, l.status into v_available, v_lot_status;

  insert into public.deliveries (trade_id, status, delivered_qty)
  values (v_trade_id, '待機中', 0)
  returning deliveries.id into v_delivery_id;

  return query select v_trade_id, v_code, v_result_time, v_available, v_lot_status, v_delivery_id;
end;
$$;

comment on function public.close_trade(text, date, uuid, uuid, numeric, integer, timestamptz) is
  'F004 A2/A3 (ALG-001): ROLE-003 closes a 相対 / せり trade, decrements the lot (0 → 確定) and creates its 待機中 delivery. 42501 / NO_BUSINESS_DAY / DAY_LOCKED / VALIDATION_FAILED / LOT_NOT_TRADABLE / BUYER_NOT_ELIGIBLE / QTY_EXCEEDS_AVAILABLE.';

revoke all on function public.close_trade(text, date, uuid, uuid, numeric, integer, timestamptz) from public, anon;
grant execute on function public.close_trade(text, date, uuid, uuid, numeric, integer, timestamptz) to authenticated;

-- PostgREST picks up the new RPCs without waiting for its schema-cache refresh.
notify pgrst, 'reload schema';
