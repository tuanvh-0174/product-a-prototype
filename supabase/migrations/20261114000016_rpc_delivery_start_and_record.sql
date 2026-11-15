-- 0016 · F005 write RPCs: start_delivery (A3) and record_delivery_piece (A4, A5)
-- Sources: deliverytracking technical-spec §3.2 (A3-A5), §4.3 (SM-001), §4.4 (BR-001..003),
-- §4.5 (ALG-001); architecture §4; gap-clarification A3, B9-B12, C2.
--
-- Same business-RPC contract as 0014 / 0015 (lib/api/map-db-error.ts): SECURITY DEFINER with an
-- empty search_path, has_role() first (42501 → 403), P0001 + APP_ERROR_CODES key for business
-- errors, auth.uid() as the actor, EXECUTE for authenticated only.
-- Day lock (BR-003, B12): the business day is the trade's business_date (never D+1); its
-- business_days row is read FOR SHARE before the delivery row is touched, so lock_business_day
-- (P6, FOR UPDATE on the same row) serialises with every delivery write.
-- The audit trigger of 0008 logs every deliveries / delivery_records row written here.

-- A3 · start_delivery (SM-001 待機中 → 引渡し中, C2) ------------------------------------------
-- One conditional UPDATE (no read-then-write): of two concurrent starts exactly one matches
-- status = 待機中, the other gets INVALID_STATE (409, FR-402). Unknown id → NOT_FOUND (404).
create or replace function public.start_delivery(p_delivery_id uuid)
returns table (id uuid, status text, delivered_qty numeric)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_day        date;
  v_day_status text;
  v_status     text;
  v_delivered  numeric;
begin
  if not public.has_role(array['ROLE-004']) then
    raise exception using errcode = '42501', message = 'start_delivery: ROLE-004 required (FR-601)';
  end if;

  select t.business_date into v_day
  from public.deliveries d
  join public.trades t on t.id = d.trade_id
  where d.id = p_delivery_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'NOT_FOUND', detail = 'delivery not found';
  end if;

  select bd.status into v_day_status from public.business_days bd where bd.date = v_day for share;
  if v_day_status is distinct from '未締め' then
    raise exception using errcode = 'P0001', message = 'DAY_LOCKED', detail = 'business day of the trade is 締め済み (BR-003)';
  end if;

  update public.deliveries d
     set status = '引渡し中'
   where d.id = p_delivery_id
     and d.status = '待機中'
  returning d.status, d.delivered_qty into v_status, v_delivered;
  if not found then
    raise exception using errcode = 'P0001', message = 'INVALID_STATE', detail = 'delivery is not 待機中 (SM-001, FR-402)';
  end if;

  return query select p_delivery_id, v_status, v_delivered;
end;
$$;

comment on function public.start_delivery(uuid) is
  'F005 A3 (C2): ROLE-004 moves a delivery 待機中 → 引渡し中. 42501 / NOT_FOUND / DAY_LOCKED / INVALID_STATE.';

revoke all on function public.start_delivery(uuid) from public, anon;
grant execute on function public.start_delivery(uuid) to authenticated;

-- A4 / A5 · record_delivery_piece (ALG-001) ----------------------------------------------------
-- p_qty = the piece (A4); p_qty null = "confirm completion" (A5): the remaining quantity, taken
-- under the row lock, so the server never trusts a remaining value computed earlier.
--   BR-003 day of the trade FOR SHARE: 締め済み → DAY_LOCKED (409).
--   the delivery row is locked FOR UPDATE; 完了 → INVALID_STATE (409).
--   BR-004 (A4) qty > 0 with the precision of the lot's unit → else INVALID_QTY (422).
--   BR-001 delivered_qty + qty <= trades.qty → else OVER_REMAINING (422).
--   BR-002 reaching trades.qty sets 完了 in the same transaction; otherwise 引渡し中 (a first piece
--          on a 待機中 delivery also starts it, SM-001).
-- Invariant: deliveries.delivered_qty = sum(delivery_records.qty) <= trades.qty.
-- recorded_at = clock_timestamp() taken under the row lock, so history order follows commit order.
create or replace function public.record_delivery_piece(p_delivery_id uuid, p_qty numeric default null)
returns table (id uuid, status text, delivered_qty numeric, trade_qty numeric, record_id uuid)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_day        date;
  v_day_status text;
  v_status     text;
  v_delivered  numeric;
  v_trade_qty  numeric;
  v_unit       text;
  v_decimals   smallint;
  v_qty        numeric;
  v_record_id  uuid;
begin
  if not public.has_role(array['ROLE-004']) then
    raise exception using errcode = '42501', message = 'record_delivery_piece: ROLE-004 required (FR-601)';
  end if;

  select t.business_date into v_day
  from public.deliveries d
  join public.trades t on t.id = d.trade_id
  where d.id = p_delivery_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'NOT_FOUND', detail = 'delivery not found';
  end if;

  select bd.status into v_day_status from public.business_days bd where bd.date = v_day for share;
  if v_day_status is distinct from '未締め' then
    raise exception using errcode = 'P0001', message = 'DAY_LOCKED', detail = 'business day of the trade is 締め済み (BR-003)';
  end if;

  select d.status, d.delivered_qty, t.qty, l.unit
    into v_status, v_delivered, v_trade_qty, v_unit
  from public.deliveries d
  join public.trades t on t.id = d.trade_id
  join public.lots l on l.id = t.lot_id
  where d.id = p_delivery_id
  for update of d;
  if v_status = '完了' then
    raise exception using errcode = 'P0001', message = 'INVALID_STATE', detail = 'delivery is already 完了 (SM-001)';
  end if;

  if p_qty is null then
    v_qty := v_trade_qty - v_delivered;
    if v_qty <= 0 then
      raise exception using errcode = 'P0001', message = 'INVALID_STATE', detail = 'nothing left to deliver (A5)';
    end if;
  else
    select u.decimal_places into v_decimals from public.units u where u.code = v_unit;
    if p_qty <= 0 or p_qty <> round(p_qty, v_decimals) then
      raise exception using errcode = 'P0001', message = 'INVALID_QTY',
        detail = format('qty: > 0 with at most %s decimal place(s) for unit %s (BR-004)', v_decimals, v_unit);
    end if;
    if v_delivered + p_qty > v_trade_qty then
      raise exception using errcode = 'P0001', message = 'OVER_REMAINING',
        detail = format('qty %s > remaining %s (BR-001)', p_qty, v_trade_qty - v_delivered);
    end if;
    v_qty := p_qty;
  end if;

  insert into public.delivery_records (delivery_id, qty, recorded_at, recorded_by)
  values (p_delivery_id, v_qty, clock_timestamp(), auth.uid())
  returning delivery_records.id into v_record_id;

  v_delivered := v_delivered + v_qty;
  update public.deliveries d
     set delivered_qty = v_delivered,
         status = case when v_delivered = v_trade_qty then '完了' else '引渡し中' end
   where d.id = p_delivery_id
  returning d.status into v_status;

  return query select p_delivery_id, v_status, v_delivered, v_trade_qty, v_record_id;
end;
$$;

comment on function public.record_delivery_piece(uuid, numeric) is
  'F005 A4/A5 (ALG-001): ROLE-004 records a delivery piece (p_qty null = the remaining quantity); reaching the trade qty sets 完了. 42501 / NOT_FOUND / DAY_LOCKED / INVALID_STATE / INVALID_QTY / OVER_REMAINING.';

revoke all on function public.record_delivery_piece(uuid, numeric) from public, anon;
grant execute on function public.record_delivery_piece(uuid, numeric) to authenticated;

-- PostgREST picks up the new RPCs without waiting for its schema-cache refresh.
notify pgrst, 'reload schema';
