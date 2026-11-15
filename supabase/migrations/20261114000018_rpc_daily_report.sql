-- 0018 · F007 daily_report(date): the four report blocks of one business day as jsonb
-- Sources: dailyreport technical-spec §3.1 (A1 Result shape, BR-001..003, DEC-001), §4.5 ALG-001,
-- §5.3 decision C1; gap-clarification B1, B27, B29, B30, C1.
--
-- C1: ROLE-008 reads the report through this SECURITY DEFINER function only; it gets no RLS SELECT
-- on lots / trades / deliveries / participants (0007 is not widened). has_role() is the FIRST
-- statement (42501 -> 403). Read-only (STABLE): one snapshot for the whole report, no writes, so no
-- audit rows. Only codes, names and display_name leave the function — never participants.contact or
-- profiles.email.
--   BR-001 qty is summed per unit (case and kg never added together); amount = sum(qty x unit_price),
--          no tax; the trade total has a count and an amount, never a qty.
--   BR-002 no business_days row -> NO_BUSINESS_DAY (422). The route rejects a malformed date (400).
--   BR-003 lots by lots.business_date; trades and deliveries by trades.business_date, 確定 only;
--          reconciliation = the latest version of the day (B27).
create or replace function public.daily_report(p_date date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_day        jsonb;
  v_lots       jsonb;
  v_trades     jsonb;
  v_deliveries jsonb;
  v_rec        jsonb;
begin
  if not public.has_role(array['ROLE-005', 'ROLE-008', 'ROLE-009']) then
    raise exception using errcode = '42501', message = 'daily_report: ROLE-005, ROLE-008 or ROLE-009 required (A0, B30)';
  end if;

  select jsonb_build_object('status', bd.status, 'lockedBy', pr.display_name, 'lockedAt', bd.locked_at)
    into v_day
  from public.business_days bd
  left join public.profiles pr on pr.id = bd.locked_by
  where bd.date = p_date;
  if not found then
    raise exception using errcode = 'P0001', message = 'NO_BUSINESS_DAY', detail = 'no business_days row for this date (BR-002)';
  end if;

  -- Lots and appraisals: counts by lot status; the current result of a lot is its newest appraisal
  -- (appraised_at desc, id desc, as in F003).
  with day_lots as (
    select l.id, l.status from public.lots l where l.business_date = p_date
  ), latest as (
    select distinct on (a.lot_id) a.lot_id, a.result_code
    from public.appraisals a
    join day_lots dl on dl.id = a.lot_id
    order by a.lot_id, a.appraised_at desc, a.id desc
  )
  select jsonb_build_object(
    'total', (select count(*) from day_lots),
    'byStatus', jsonb_build_object(
      '受付', (select count(*) from day_lots where status = '受付'),
      '下見済', (select count(*) from day_lots where status = '下見済'),
      '確定', (select count(*) from day_lots where status = '確定')),
    'appraisedCount', (select count(*) from latest),
    'appraisalByResult', coalesce((
      select jsonb_agg(jsonb_build_object('result', rc.code, 'label', rc.label, 'count', x.n) order by rc.sort_order)
      from (select result_code, count(*) as n from latest group by result_code) x
      join public.record_candidates rc on rc.code = x.result_code), '[]'::jsonb))
  into v_lots;

  -- Trades: totals, by kind (相対 first), by (kind, item, unit).
  with day_trades as (
    select t.kind, t.qty, t.qty * t.unit_price as amount, l.item_id, i.name as item, l.unit, u.decimal_places
    from public.trades t
    join public.lots l on l.id = t.lot_id
    join public.items i on i.id = l.item_id
    join public.units u on u.code = l.unit
    where t.business_date = p_date and t.status = '確定'
  )
  select jsonb_build_object(
    'count', (select count(*) from day_trades),
    'amount', (select coalesce(sum(amount), 0) from day_trades),
    'byKind', coalesce((
      select jsonb_agg(jsonb_build_object('kind', k.kind, 'count', k.n, 'amount', k.amount)
                       order by array_position(array['相対', 'せり'], k.kind))
      from (select kind, count(*) as n, sum(amount) as amount from day_trades group by kind) k), '[]'::jsonb),
    'byItem', coalesce((
      select jsonb_agg(jsonb_build_object('kind', g.kind, 'item', g.item, 'unit', g.unit, 'unitDecimals', g.decimal_places,
                                          'count', g.n, 'qty', g.qty, 'amount', g.amount)
                       order by array_position(array['相対', 'せり'], g.kind), g.item, g.unit)
      from (select kind, item_id, item, unit, decimal_places, count(*) as n, sum(qty) as qty, sum(amount) as amount
            from day_trades group by kind, item_id, item, unit, decimal_places) g), '[]'::jsonb))
  into v_trades;

  -- Deliveries of the day's 確定 trades: counts by status and every delivery not yet 完了.
  with day_deliveries as (
    select d.status, d.delivered_qty, t.trade_code, t.qty, p.code as buyer_code, p.name as buyer, l.unit, u.decimal_places
    from public.deliveries d
    join public.trades t on t.id = d.trade_id
    join public.lots l on l.id = t.lot_id
    join public.units u on u.code = l.unit
    join public.participants p on p.id = t.buyer_participant_id
    where t.business_date = p_date and t.status = '確定'
  )
  select jsonb_build_object(
    'total', (select count(*) from day_deliveries),
    'byStatus', jsonb_build_object(
      '待機中', (select count(*) from day_deliveries where status = '待機中'),
      '引渡し中', (select count(*) from day_deliveries where status = '引渡し中'),
      '完了', (select count(*) from day_deliveries where status = '完了')),
    'outstanding', coalesce((
      select jsonb_agg(jsonb_build_object('tradeCode', o.trade_code, 'buyerCode', o.buyer_code, 'buyer', o.buyer,
                                          'unit', o.unit, 'unitDecimals', o.decimal_places, 'qty', o.qty,
                                          'delivered', o.delivered_qty, 'remaining', o.qty - o.delivered_qty, 'status', o.status)
                       order by array_position(array['待機中', '引渡し中'], o.status), o.trade_code)
      from day_deliveries o
      where o.status <> '完了'), '[]'::jsonb))
  into v_deliveries;

  -- Latest reconciliation of the day (null when none: DEC-001 "not built yet").
  select jsonb_build_object('exists', true, 'version', r.version, 'status', r.status, 'diffCount', r.diff_count,
                            'checkedBy', pr.display_name, 'checkedAt', r.checked_at, 'note', r.note)
    into v_rec
  from public.reconciliations r
  left join public.profiles pr on pr.id = r.checked_by
  where r.business_date = p_date
  order by r.version desc
  limit 1;

  return jsonb_build_object('date', p_date, 'day', v_day, 'lots', v_lots, 'trades', v_trades,
                            'deliveries', v_deliveries, 'reconciliation', v_rec);
end;
$$;

comment on function public.daily_report(date) is
  'F007 A1 (C1): the daily report of one business day as jsonb {date, day, lots, trades, deliveries, reconciliation}. ROLE-005/008/009, else 42501; NO_BUSINESS_DAY when the day does not exist. No contact or email.';

revoke all on function public.daily_report(date) from public, anon;
grant execute on function public.daily_report(date) to authenticated;

-- PostgREST picks up the new RPC without waiting for its schema-cache refresh.
notify pgrst, 'reload schema';
