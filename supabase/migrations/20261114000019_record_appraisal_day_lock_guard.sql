-- 0019 · R27 fix: record_appraisal (F003 A5) honours the day lock (F006 BR-001)
-- 0014 never read public.business_days, so an appraisal of a lot whose business day is 締め済み
-- succeeded and changed that locked day's daily report (appraisedCount, appraisalByResult).
-- This redefinition keeps the signature, return shape, grants and every existing check of 0014
-- and adds one guard, same pattern as close_trade (0015) and start_delivery (0016):
--   the lot's business_days row is read FOR SHARE before the lot row is locked; a day that is not
--   未締め → P0001 DAY_LOCKED (409, lib/api/map-db-error.ts). lock_business_day (0017) takes
--   FOR UPDATE on the same row, so a lock and an appraisal of that day serialise (ALG-002): the
--   appraisal either commits before the lock reads the day, or waits and then gets DAY_LOCKED.
-- Check order: role (42501) → input (VALIDATION_FAILED, unchanged) → lot exists (NOT_FOUND) →
-- day lock (DAY_LOCKED) → lot FOR UPDATE → 確定 (LOT_FINALIZED) → newest appraisal (STALE_LOT).
-- lots.business_date is set once by create_lot and never updated, so reading it before the
-- locks is safe; lock order day → lot matches close_trade.
-- Contract of 0014 unchanged: SECURITY DEFINER, empty search_path (every object schema-qualified),
-- has_role() first, auth.uid() as the actor, EXECUTE for authenticated only.

-- A5 · record_appraisal ------------------------------------------------------------
-- BR-006 result_code from record_candidates (no default), note <= 500 (blank → null).
-- BR-001 (F006) the lot's business day must be 未締め → else DAY_LOCKED (409).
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
  v_note       text := nullif(btrim(p_note), '');
  v_day        date;
  v_day_status text;
  v_status     text;
  v_latest     uuid;
  v_id         uuid;
  v_at         timestamptz;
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

  select l.business_date into v_day from public.lots l where l.id = p_lot_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'NOT_FOUND', detail = 'lot not found';
  end if;

  select bd.status into v_day_status from public.business_days bd where bd.date = v_day for share;
  if v_day_status is distinct from '未締め' then
    raise exception using errcode = 'P0001', message = 'DAY_LOCKED', detail = 'business day of the lot is 締め済み (BR-001)';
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
  'F003 A5: ROLE-002 appends an appraisal (受付 → 下見済) on a lot whose business day is 未締め; returns (id, appraised_at). 42501 / VALIDATION_FAILED / NOT_FOUND / DAY_LOCKED / LOT_FINALIZED / STALE_LOT.';

revoke all on function public.record_appraisal(uuid, text, text, uuid) from public, anon;
grant execute on function public.record_appraisal(uuid, text, text, uuid) to authenticated;

-- PostgREST picks up the redefined RPC without waiting for its schema-cache refresh.
notify pgrst, 'reload schema';
