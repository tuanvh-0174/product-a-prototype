-- 0020 · F006 A4 in one call: list_business_days(p_limit)
-- Sources: dailyreconciliationlock technical-spec §3 A4 (BusinessDaysRoute#GET), §4.4 BR-003; P6 review
-- (P7 scope): listBusinessDays read every business_days row and every reconciliations version, then
-- called reconciliation_blockers once per 未締め day (N+1, unbounded).
--
-- This function returns the newest p_limit days (newest first) with, per day, the locker's name, the
-- latest sheet summary (version, diff_count, checker's name) and, for 未締め days only, the BR-003
-- blockers from reconciliation_blockers (0017) — the same function lock_business_day relies on, so no
-- rule is copied. 締め済み days get an empty array (the lock is one-way, BR-005).
-- Contract of 0014-0019: SECURITY DEFINER, empty search_path (every object schema-qualified),
-- has_role() FIRST (42501 -> 403) with the same reader set as the A4 route and the business_days /
-- reconciliations SELECT policies (ROLE-005 / 008 / 009), EXECUTE for authenticated only. Read-only.
-- Names come from profiles.display_name only (readable by every signed-in user, 0009); no email.
create or replace function public.list_business_days(p_limit integer)
returns table (
  date            date,
  status          text,
  locked_at       timestamptz,
  locked_by_name  text,
  version         integer,
  diff_count      integer,
  checked_by_name text,
  blockers        text[]
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.has_role(array['ROLE-005', 'ROLE-008', 'ROLE-009']) then
    raise exception using errcode = '42501', message = 'list_business_days: ROLE-005, ROLE-008 or ROLE-009 required (A0)';
  end if;
  if p_limit is null or p_limit < 1 or p_limit > 366 then
    raise exception using errcode = 'P0001', message = 'VALIDATION_FAILED', detail = 'p_limit: 1..366';
  end if;

  return query
  select
    d.date,
    d.status,
    d.locked_at,
    locker.display_name,
    r.version,
    r.diff_count,
    checker.display_name,
    case when d.status = '未締め' then public.reconciliation_blockers(d.date) else array[]::text[] end
  from (
    select bd.date, bd.status, bd.locked_at, bd.locked_by
    from public.business_days bd
    order by bd.date desc
    limit p_limit
  ) d
  left join public.profiles locker on locker.id = d.locked_by
  left join lateral (
    select rc.version, rc.diff_count, rc.checked_by
    from public.reconciliations rc
    where rc.business_date = d.date
    order by rc.version desc
    limit 1
  ) r on true
  left join public.profiles checker on checker.id = r.checked_by
  order by d.date desc;
end;
$$;

comment on function public.list_business_days(integer) is
  'F006 A4: newest p_limit (1..366) business days with locker name, latest sheet summary and BR-003 blockers (未締め only, from reconciliation_blockers). ROLE-005/008/009, else 42501.';

revoke all on function public.list_business_days(integer) from public, anon;
grant execute on function public.list_business_days(integer) to authenticated;
