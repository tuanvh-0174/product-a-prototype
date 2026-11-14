-- 0011 · F002 effective participant status for the API (Phase 3)
-- Sources: participantregistry technical-spec A1-A6 / §4.4 (BR-004..006), gap-clarification B1, B13.
--
-- The API never recomputes the effective status in TypeScript: it reads it from this
-- view, which calls participant_effective_status (0006, shared with close_trade) with
-- the current business date D. Both objects run with the caller's rights, so the RLS
-- of participants and business_days applies unchanged.

-- B1: the current business date is the latest 未締め day; null when every day is locked
-- (the API then refuses date-dependent actions instead of guessing a date).
create or replace function public.current_business_date()
returns date
language sql
stable
security invoker
set search_path = ''
as $$
  select max(bd.date)
  from public.business_days bd
  where bd.status = '未締め';
$$;

comment on function public.current_business_date() is
  'Current business date D = latest 未締め business_days row (B1); null when none. Runs as the caller (RLS applies).';

revoke all on function public.current_business_date() from public, anon;
grant execute on function public.current_business_date() to authenticated, service_role;

-- One row per participant with the date-derived fields of F002:
--   reference_date   D (same value on every row, evaluated once per query)
--   effective_status participant_effective_status(p, D) — 失効 once valid_to <= D (B5, B13)
--   days_left        valid_to - D (null without valid_to); A6 groups rows on it (BR-006)
-- `contact` is deliberately left out: A1/A6 never return it and A2 reads it from the
-- table only for ROLE-005/009 (DEC-001), so the view adds no new path to it.
-- security_invoker: the participants RLS policies of the caller apply (not the owner's).
create view public.participants_effective
with (security_invoker = true)
as
select
  p.id,
  p.code,
  p.name,
  p.type,
  p.basis,
  p.basis_no,
  p.valid_from,
  p.valid_to,
  p.status,
  p.last_reason,
  p.created_at,
  p.updated_at,
  d.reference_date,
  public.participant_effective_status(p, d.reference_date) as effective_status,
  p.valid_to - d.reference_date as days_left
from public.participants p
cross join (select public.current_business_date() as reference_date) d;

comment on view public.participants_effective is
  'F002 read model: participants (without contact) + D, effective_status and days_left. security_invoker, read-only.';

-- Explicit privileges (0009 turned off default grants): read-only for signed-in users.
revoke all on table public.participants_effective from public, anon, authenticated;
grant select on table public.participants_effective to authenticated, service_role;
