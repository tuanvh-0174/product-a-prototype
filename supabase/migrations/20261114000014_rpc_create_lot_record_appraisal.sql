-- 0014 · F003 write RPCs: create_lot (A4) and record_appraisal (A5)
-- Sources: lotintakeappraisal technical-spec §3.2 / §3.3 (BR-001..008), §4.2 (RLS: the only
-- write paths to lots / appraisals), §4.6 LOT_CODE_FORMAT; gap-clarification A1, A3, B1, B23, C2.
--
-- Both functions follow the business-RPC contract of lib/api/map-db-error.ts:
--   * SECURITY DEFINER (0007 gives clients no INSERT/UPDATE on lots / appraisals) with an
--     empty search_path, so every object below is schema-qualified.
--   * has_role() is the FIRST statement: no session or wrong role → SQLSTATE 42501 → 403.
--   * Business errors: errcode P0001, message = an APP_ERROR_CODES key (DAY_NOT_OPEN,
--     INVALID_WHOLESALER, LOT_FINALIZED, STALE_LOT, NOT_FOUND, VALIDATION_FAILED). `detail`
--     is for the SQL editor only; the UI text comes from the apiErrors catalog.
--   * `#variable_conflict use_column`: the RETURNS TABLE names (id, ...) never shadow columns.
--   * The acting user is auth.uid() (request JWT), never an argument (created_by, appraised_by).
--   * EXECUTE: revoked from public / anon, granted to authenticated only (0010 removed the
--     global default, this grant is the only way in).
-- The audit trigger of 0008 logs every lots / appraisals row written here (actor = auth.uid()).

-- A4 · create_lot ---------------------------------------------------------------
-- BR-001 qty > 0 with the precision of the unit (units.decimal_places: case 0, kg 1). The
--        argument is unconstrained numeric, so 12.55 is rejected here instead of being rounded
--        by the numeric(12,1) column; the table CHECKs stay as the last layer.
-- BR-002 business_date = current_business_date() (latest 未締め, B1). The day row is read
--        FOR SHARE: lock_business_day (P6) updates it, so a lock and an intake on the same day
--        serialise and no lot lands on a day that was locked meanwhile.
-- BR-003 wholesaler = participant of type 卸売業者, effective status 有効 on that day
--        (participant_effective_status, column form, B13) and already valid (valid_from <= day).
-- BR-004 available_qty starts equal to initial_qty; status starts at 受付 (SM-001).
-- lot_code = L{YYMMDD of business_date}-{global sequence, at least 4 digits} (FR-002: never reused).
create or replace function public.create_lot(
  p_wholesaler_id   uuid,
  p_shipper         text,
  p_item_id         uuid,
  p_package_type_id uuid,
  p_unit            text,
  p_initial_qty     numeric
)
returns table (id uuid, lot_code text)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_shipper    text := btrim(p_shipper);
  v_decimals   smallint;
  v_day        date;
  v_type       text;
  v_status     text;
  v_valid_from date;
  v_seq        text;
  v_code       text;
  v_id         uuid;
begin
  if not public.has_role(array['ROLE-001']) then
    raise exception using errcode = '42501', message = 'create_lot: ROLE-001 required (FR-602)';
  end if;

  if v_shipper is null or char_length(v_shipper) not between 1 and 100 then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED', detail = 'shipper: 1-100 characters';
  end if;
  if not exists (select 1 from public.items i where i.id = p_item_id) then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED', detail = 'item_id: unknown item';
  end if;
  if not exists (select 1 from public.package_types pt where pt.id = p_package_type_id) then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED', detail = 'package_type_id: unknown package type';
  end if;

  select u.decimal_places into v_decimals from public.units u where u.code = p_unit;
  if v_decimals is null then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED', detail = 'unit: unknown unit';
  end if;
  if p_initial_qty is null or p_initial_qty <= 0 or p_initial_qty <> round(p_initial_qty, v_decimals) then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED',
      detail = format('initial_qty: must be > 0 with at most %s decimal place(s) for unit %s (BR-001)', v_decimals, p_unit);
  end if;

  v_day := public.current_business_date();
  if v_day is null then
    raise exception using errcode = 'P0001', message = 'DAY_NOT_OPEN', detail = 'no 未締め business day (BR-002)';
  end if;
  perform 1 from public.business_days bd where bd.date = v_day and bd.status = '未締め' for share;
  if not found then
    raise exception using errcode = 'P0001', message = 'DAY_NOT_OPEN', detail = 'business day was just locked (BR-002)';
  end if;

  select p.type, public.participant_effective_status(p.status, p.valid_to, v_day), p.valid_from
    into v_type, v_status, v_valid_from
  from public.participants p
  where p.id = p_wholesaler_id;
  if not found or v_type <> '卸売業者' or v_status is distinct from '有効' or v_valid_from > v_day then
    raise exception using errcode = 'P0001', message = 'INVALID_WHOLESALER',
      detail = 'wholesaler must be a 卸売業者 that is 有効 on the business day (BR-003)';
  end if;

  v_seq := nextval('public.lot_code_seq')::text;
  v_code := format('L%s-%s', to_char(v_day, 'YYMMDD'), lpad(v_seq, greatest(4, char_length(v_seq)), '0'));

  insert into public.lots (
    lot_code, business_date, wholesaler_id, shipper, item_id, package_type_id, unit,
    initial_qty, available_qty, status, created_by)
  values (
    v_code, v_day, p_wholesaler_id, v_shipper, p_item_id, p_package_type_id, p_unit,
    p_initial_qty, p_initial_qty, '受付', auth.uid())
  returning lots.id into v_id;

  return query select v_id, v_code;
end;
$$;

comment on function public.create_lot(uuid, text, uuid, uuid, text, numeric) is
  'F003 A4 (C2): ROLE-001 creates a 受付 lot on the current business day; returns (id, lot_code). 42501 / DAY_NOT_OPEN / INVALID_WHOLESALER / VALIDATION_FAILED.';

revoke all on function public.create_lot(uuid, text, uuid, uuid, text, numeric) from public, anon;
grant execute on function public.create_lot(uuid, text, uuid, uuid, text, numeric) to authenticated;

-- A5 · record_appraisal ------------------------------------------------------------
-- BR-006 result_code from record_candidates (no default), note <= 500 (blank → null).
-- BR-005 / B23 a 確定 lot cannot be appraised → LOT_FINALIZED (409).
-- BR-008 the lot row is locked FOR UPDATE, then the caller's based_on must equal the id of the
--        newest appraisal (null when there is none) → otherwise STALE_LOT (409), so of two
--        concurrent saves from the same screen state exactly one wins (SC-003).
-- BR-007 appraised_by = auth.uid(); the first appraisal moves 受付 → 下見済 (SM-001).
-- appraised_at = clock_timestamp() taken under the row lock, so "newest" (appraised_at desc,
-- id desc — the same order the API uses) always follows commit order.
-- Appraisals are append-only: older rows are never updated or deleted (FR-235).
create or replace function public.record_appraisal(
  p_lot_id                uuid,
  p_result_code           text,
  p_note                  text,
  p_based_on_appraisal_id uuid
)
returns table (id uuid, appraised_at timestamptz)
language plpgsql
volatile
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_note   text := nullif(btrim(p_note), '');
  v_status text;
  v_latest uuid;
  v_id     uuid;
  v_at     timestamptz;
begin
  if not public.has_role(array['ROLE-002']) then
    raise exception using errcode = '42501', message = 'record_appraisal: ROLE-002 required (FR-602)';
  end if;

  if not exists (select 1 from public.record_candidates rc where rc.code = p_result_code) then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED', detail = 'result_code: not a 記録候補 (BR-006)';
  end if;
  if v_note is not null and char_length(v_note) > 500 then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED', detail = 'note: at most 500 characters (BR-006)';
  end if;

  select l.status into v_status from public.lots l where l.id = p_lot_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'NOT_FOUND', detail = 'lot not found';
  end if;
  if v_status = '確定' then
    raise exception using errcode = 'P0001', message = 'LOT_FINALIZED', detail = 'lot is 確定 (BR-005, B23)';
  end if;

  select a.id into v_latest
  from public.appraisals a
  where a.lot_id = p_lot_id
  order by a.appraised_at desc, a.id desc
  limit 1;
  if v_latest is distinct from p_based_on_appraisal_id then
    raise exception using errcode = 'P0001', message = 'STALE_LOT',
      detail = 'based_on_appraisal_id is not the newest appraisal of the lot (BR-008)';
  end if;

  v_at := clock_timestamp();
  insert into public.appraisals (lot_id, result_code, note, appraised_by, appraised_at)
  values (p_lot_id, p_result_code, v_note, auth.uid(), v_at)
  returning appraisals.id into v_id;

  if v_status = '受付' then
    update public.lots set status = '下見済' where lots.id = p_lot_id;
  end if;

  return query select v_id, v_at;
end;
$$;

comment on function public.record_appraisal(uuid, text, text, uuid) is
  'F003 A5: ROLE-002 appends an appraisal (受付 → 下見済); returns (id, appraised_at). 42501 / NOT_FOUND / LOT_FINALIZED / STALE_LOT / VALIDATION_FAILED.';

revoke all on function public.record_appraisal(uuid, text, text, uuid) from public, anon;
grant execute on function public.record_appraisal(uuid, text, text, uuid) to authenticated;

-- PostgREST picks up the new RPCs without waiting for its schema-cache refresh.
notify pgrst, 'reload schema';
