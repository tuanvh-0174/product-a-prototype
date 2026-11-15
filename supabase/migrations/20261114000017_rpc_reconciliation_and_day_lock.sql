-- 0017 · F006 reconciliation sheet and business-day lock RPCs
-- Sources: dailyreconciliationlock technical-spec §3.1 / §3.2 (A1-A5), §4.4 (BR-001..005),
-- §4.5 (ALG-001, ALG-002, INT-001, INT-002); gap-clarification A3, B9, B24, B27.
--
-- Same business-RPC contract as 0014-0016 (lib/api/map-db-error.ts): SECURITY DEFINER with an empty
-- search_path, every object schema-qualified, has_role() FIRST (42501 -> 403), P0001 + an
-- APP_ERROR_CODES key for business errors (`detail` / `hint` are machine text, never UI text),
-- auth.uid() as the actor, EXECUTE revoked from public / anon and granted to authenticated only.
--
-- One formula (BR-002): reconciliation_lines(date) is the only definition of a sheet's lines. build
-- stores it, confirm and lock compare against it, and reconciliation_blockers (A1 stale flag, A4
-- blockers, A5 lock check) calls it. No TypeScript copy exists.
--
-- Day lock (BR-001, ALG-002): every writer takes the business_days row FOR UPDATE right after the
-- role check. close_trade / start_delivery / record_delivery_piece / create_lot read that row
-- FOR SHARE (0014-0016) and FK inserts take FOR KEY SHARE, so a lock waits for in-flight writes of
-- the day to commit, and the lock check that follows (a new statement, new snapshot under READ
-- COMMITTED) sees them. Once 締め済み is committed every later write of the day gets DAY_LOCKED.
-- One-way (BR-005, B24): no function sets 締め済み back to 未締め and clients have no UPDATE grant on
-- business_days (0007).
-- The audit trigger of 0008 logs every reconciliations / business_days row written here.

-- ALG-001 · reconciliation_lines(date) ----------------------------------------------------------
-- 確定 trades of the day grouped by (buyer, lot unit): count, qty, delivered, amount (qty x unit
-- price, no tax, B25) and the number of trades not fully delivered. Units are never mixed (case and
-- kg do not add up). Fixed order (buyer_code, unit) so two results compare equal as jsonb; jsonb
-- compares numbers by value (20 = 20.0). Same keys and order as the seeded sheet (seed.sql).
-- SECURITY DEFINER because ROLE-008 has no row access to trades / lots / deliveries / participants
-- (C1); the role check limits it to the sheet readers ROLE-005 / ROLE-008 / ROLE-009.
create or replace function public.reconciliation_lines(p_date date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.has_role(array['ROLE-005', 'ROLE-008', 'ROLE-009']) then
    raise exception using errcode = '42501', message = 'reconciliation_lines: ROLE-005, ROLE-008 or ROLE-009 required (A0)';
  end if;

  return (
    select coalesce(jsonb_agg(jsonb_build_object(
             'buyer_participant_id', g.buyer_participant_id,
             'buyer_code', g.buyer_code,
             'buyer_name', g.buyer_name,
             'unit', g.unit,
             'trade_count', g.trade_count,
             'trade_qty', g.trade_qty,
             'delivered_qty', g.delivered_qty,
             'amount', g.amount,
             'diff_count', g.diff_count) order by g.buyer_code, g.unit), '[]'::jsonb)
    from (
      select
        p.id   as buyer_participant_id,
        p.code as buyer_code,
        p.name as buyer_name,
        l.unit,
        count(*)                                                    as trade_count,
        sum(t.qty)                                                  as trade_qty,
        sum(coalesce(d.delivered_qty, 0))                           as delivered_qty,
        sum(t.qty * t.unit_price)                                   as amount,
        count(*) filter (where coalesce(d.delivered_qty, 0) < t.qty) as diff_count
      from public.trades t
      join public.lots l on l.id = t.lot_id
      join public.participants p on p.id = t.buyer_participant_id
      left join public.deliveries d on d.trade_id = t.id
      where t.business_date = p_date
        and t.status = '確定'
      group by p.id, p.code, p.name, l.unit
    ) g
  );
end;
$$;

comment on function public.reconciliation_lines(date) is
  'F006 ALG-001 / BR-002: the lines of the reconciliation sheet of a day (jsonb array, ordered by buyer_code, unit). The single formula used by build, confirm, lock and the stale flag. ROLE-005/008/009, else 42501.';

revoke all on function public.reconciliation_lines(date) from public, anon;
grant execute on function public.reconciliation_lines(date) to authenticated;

-- BR-003 · reconciliation_blockers(date) ---------------------------------------------------------
-- Why the latest sheet of a day cannot be locked: {NO_RECONCILIATION} when there is none; otherwise
-- NOT_CONFIRMED (checked_by null) and / or RECONCILIATION_STALE (stored lines differ from
-- reconciliation_lines now). Empty = lockable. The day's own status is the caller's concern (A1 / A4
-- show it for 未締め days only; lock_business_day checks 締め済み first, under its row lock).
create or replace function public.reconciliation_blockers(p_date date)
returns text[]
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_lines    jsonb;
  v_checked  uuid;
  v_blockers text[] := array[]::text[];
begin
  if not public.has_role(array['ROLE-005', 'ROLE-008', 'ROLE-009']) then
    raise exception using errcode = '42501', message = 'reconciliation_blockers: ROLE-005, ROLE-008 or ROLE-009 required (A0)';
  end if;

  select r.lines, r.checked_by into v_lines, v_checked
  from public.reconciliations r
  where r.business_date = p_date
  order by r.version desc
  limit 1;
  if not found then
    return array['NO_RECONCILIATION'];
  end if;

  if v_checked is null then
    v_blockers := array_append(v_blockers, 'NOT_CONFIRMED');
  end if;
  if v_lines is distinct from public.reconciliation_lines(p_date) then
    v_blockers := array_append(v_blockers, 'RECONCILIATION_STALE');
  end if;
  return v_blockers;
end;
$$;

comment on function public.reconciliation_blockers(date) is
  'F006 BR-003: blockers of the latest sheet of a day (NO_RECONCILIATION | NOT_CONFIRMED, RECONCILIATION_STALE); empty = lockable. Used by A1 (stale), A4 and lock_business_day. ROLE-005/008/009, else 42501.';

revoke all on function public.reconciliation_blockers(date) from public, anon;
grant execute on function public.reconciliation_blockers(date) to authenticated;

-- A2 · build_reconciliation(date) ----------------------------------------------------------------
-- ALG-002: role -> day row FOR UPDATE (none -> NO_BUSINESS_DAY 422, 締め済み -> DAY_LOCKED 409) ->
-- lines from reconciliation_lines -> new row version = max + 1 (older versions stay as history),
-- status 暫定, unconfirmed (B27). The row lock serialises two builds of the same day, so their
-- versions follow each other.
create or replace function public.build_reconciliation(p_date date)
returns table (id uuid, business_date date, version integer, status text, diff_count integer, created_at timestamptz)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_day_status text;
  v_lines      jsonb;
  v_diff       integer;
  v_version    integer;
  v_id         uuid;
  v_at         timestamptz;
begin
  if not public.has_role(array['ROLE-005']) then
    raise exception using errcode = '42501', message = 'build_reconciliation: ROLE-005 required (FR-601)';
  end if;

  select bd.status into v_day_status from public.business_days bd where bd.date = p_date for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'NO_BUSINESS_DAY', detail = 'no business_days row for this date';
  end if;
  if v_day_status = '締め済み' then
    raise exception using errcode = 'P0001', message = 'DAY_LOCKED', detail = 'business day is 締め済み (BR-001)';
  end if;

  v_lines := public.reconciliation_lines(p_date);
  select coalesce(sum((e ->> 'diff_count')::integer), 0) into v_diff from jsonb_array_elements(v_lines) e;
  select coalesce(max(r.version), 0) + 1 into v_version from public.reconciliations r where r.business_date = p_date;

  insert into public.reconciliations (business_date, version, status, diff_count, lines, created_by)
  values (p_date, v_version, '暫定', v_diff, v_lines, auth.uid())
  returning reconciliations.id, reconciliations.created_at into v_id, v_at;

  return query select v_id, p_date, v_version, '暫定'::text, v_diff, v_at;
end;
$$;

comment on function public.build_reconciliation(date) is
  'F006 A2 (ALG-002): ROLE-005 builds a new 暫定 version of the day''s sheet from reconciliation_lines. 42501 / NO_BUSINESS_DAY / DAY_LOCKED.';

revoke all on function public.build_reconciliation(date) from public, anon;
grant execute on function public.build_reconciliation(date) to authenticated;

-- A3 · confirm_reconciliation(id, note) ---------------------------------------------------------
-- Role -> the sheet's day row FOR UPDATE (unknown sheet -> NOT_FOUND 404; 締め済み -> DAY_LOCKED
-- 409) -> note <= 500 (VALIDATION_FAILED) -> BR-004 only the latest version (NOT_LATEST_VERSION
-- 409), not yet confirmed (INVALID_STATE 409) -> BR-002 stored lines still equal
-- reconciliation_lines (RECONCILIATION_STALE 409) -> diff_count > 0 needs a non-blank note
-- (NOTE_REQUIRED 422). Then checked_by / checked_at / note are written once; status stays 暫定.
-- Every check runs under the day lock, which every writer of reconciliations also takes.
create or replace function public.confirm_reconciliation(p_id uuid, p_note text default null)
returns table (id uuid, business_date date, version integer, checked_by uuid, checked_at timestamptz, note text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_note       text := nullif(btrim(p_note), '');
  v_date       date;
  v_day_status text;
  v_version    integer;
  v_latest     integer;
  v_checked    uuid;
  v_diff       integer;
  v_lines      jsonb;
  v_at         timestamptz;
begin
  if not public.has_role(array['ROLE-005']) then
    raise exception using errcode = '42501', message = 'confirm_reconciliation: ROLE-005 required (FR-601)';
  end if;

  select bd.date, bd.status into v_date, v_day_status
  from public.business_days bd
  where bd.date = (select r.business_date from public.reconciliations r where r.id = p_id)
  for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'NOT_FOUND', detail = 'reconciliation not found';
  end if;
  if v_day_status = '締め済み' then
    raise exception using errcode = 'P0001', message = 'DAY_LOCKED', detail = 'business day is 締め済み (BR-001, FR-402)';
  end if;
  if v_note is not null and char_length(v_note) > 500 then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED', detail = 'note: at most 500 characters (BR-004)';
  end if;

  select r.version, r.checked_by, r.diff_count, r.lines into v_version, v_checked, v_diff, v_lines
  from public.reconciliations r
  where r.id = p_id;
  select max(r.version) into v_latest from public.reconciliations r where r.business_date = v_date;
  if v_version <> v_latest then
    raise exception using errcode = 'P0001', message = 'NOT_LATEST_VERSION', detail = format('version %s, latest %s (BR-004)', v_version, v_latest);
  end if;
  if v_checked is not null then
    raise exception using errcode = 'P0001', message = 'INVALID_STATE', detail = 'reconciliation is already confirmed (BR-004)';
  end if;
  if v_lines is distinct from public.reconciliation_lines(v_date) then
    raise exception using errcode = 'P0001', message = 'RECONCILIATION_STALE', detail = 'source data changed since the build (BR-002)';
  end if;
  if v_diff > 0 and v_note is null then
    raise exception using errcode = 'P0001', message = 'NOTE_REQUIRED', detail = 'diff_count > 0 needs a note (BR-004)';
  end if;

  v_at := now();
  update public.reconciliations r
     set checked_by = auth.uid(), checked_at = v_at, note = v_note
   where r.id = p_id
     and r.checked_by is null;

  return query select p_id, v_date, v_version, auth.uid(), v_at, v_note;
end;
$$;

comment on function public.confirm_reconciliation(uuid, text) is
  'F006 A3 (BR-004): ROLE-005 confirms the latest, unconfirmed, not stale sheet (note required when diff_count > 0). 42501 / NOT_FOUND / DAY_LOCKED / VALIDATION_FAILED / NOT_LATEST_VERSION / INVALID_STATE / RECONCILIATION_STALE / NOTE_REQUIRED.';

revoke all on function public.confirm_reconciliation(uuid, text) from public, anon;
grant execute on function public.confirm_reconciliation(uuid, text) to authenticated;

-- A5 · lock_business_day(date) ---------------------------------------------------------------------
-- ALG-002: role -> day row FOR UPDATE (waits for in-flight trade / delivery / lot writes of the day)
-- -> none -> NO_BUSINESS_DAY 422, 締め済み -> DAY_LOCKED 409 (also the loser of two concurrent locks,
-- FR-403) -> BR-003 reconciliation_blockers, recomputed now -> any blocker -> LOCK_CONDITIONS_NOT_MET
-- 409 with the blocker codes in HINT ("NOT_CONFIRMED,RECONCILIATION_STALE") for the route to return
-- -> 未締め -> 締め済み with locked_by / locked_at (SM-001). There is no reverse path (BR-005).
create or replace function public.lock_business_day(p_date date)
returns table (business_date date, status text, locked_by uuid, locked_at timestamptz)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_status   text;
  v_blockers text[];
  v_at       timestamptz;
begin
  if not public.has_role(array['ROLE-005']) then
    raise exception using errcode = '42501', message = 'lock_business_day: ROLE-005 required (FR-601)';
  end if;

  select bd.status into v_status from public.business_days bd where bd.date = p_date for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'NO_BUSINESS_DAY', detail = 'no business_days row for this date';
  end if;
  if v_status = '締め済み' then
    raise exception using errcode = 'P0001', message = 'DAY_LOCKED', detail = 'business day is already 締め済み (BR-001, FR-403)';
  end if;

  v_blockers := public.reconciliation_blockers(p_date);
  if cardinality(v_blockers) > 0 then
    raise exception using errcode = 'P0001', message = 'LOCK_CONDITIONS_NOT_MET',
      detail = 'lock conditions not met (BR-003)', hint = array_to_string(v_blockers, ',');
  end if;

  v_at := now();
  update public.business_days bd
     set status = '締め済み', locked_by = auth.uid(), locked_at = v_at
   where bd.date = p_date;

  return query select p_date, '締め済み'::text, auth.uid(), v_at;
end;
$$;

comment on function public.lock_business_day(date) is
  'F006 A5 (ALG-002, SM-001): ROLE-005 locks a 未締め day whose latest sheet is confirmed and not stale; one-way. 42501 / NO_BUSINESS_DAY / DAY_LOCKED / LOCK_CONDITIONS_NOT_MET (hint = blocker codes).';

revoke all on function public.lock_business_day(date) from public, anon;
grant execute on function public.lock_business_day(date) to authenticated;

-- PostgREST picks up the new RPCs without waiting for its schema-cache refresh.
notify pgrst, 'reload schema';
