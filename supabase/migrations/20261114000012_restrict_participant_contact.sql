-- 0012 · F002 `contact` closed at the column level (Phase 3 review fix; forward-only)
-- Sources: participantregistry technical-spec A0 / A2 (FR-602, DEC-001), gap-clarification B13.
--
-- 0007 granted SELECT on the whole participants table, so every reader admitted by the
-- RLS policy (ROLE-003/004/005/009, ROLE-001/002 for wholesalers) could fetch `contact`
-- straight from PostgREST with their own JWT (`participants?select=contact`). RLS filters
-- rows, not columns, so this migration:
--   1. keeps SELECT for authenticated on every column except `contact`. The INSERT/UPDATE
--      column grants of 0007 are untouched: ROLE-005 still writes contact (RLS gates it);
--      write routes return only `id`, which stays readable.
--   2. adds participant_contact(id), the only read path to `contact` for ROLE-005 / ROLE-009.
--   3. rebuilds participants_effective (0011): it passed the whole row `p` to
--      participant_effective_status, and a whole-row reference needs SELECT on EVERY column
--      (contact included), so the view would fail for every role. The view now calls a
--      column-based overload; the row form (shared with close_trade, P5) delegates to it,
--      so the B13 rule still has a single definition.
-- Rule for later phases: as authenticated, never read participants as a whole row —
-- no `select=*`, no `participants(*)` embeds, no `p` passed to a function. List columns.

-- 1. B13 on plain columns -------------------------------------------------------
-- Same rule as 0006: 失効 when stored 失効, or valid_to set and valid_to <= d (B5).
-- Not STRICT (valid_to may be null), so a null date is handled explicitly: it yields
-- null, which never equals '有効' (fails closed, like the STRICT row form).
create or replace function public.participant_effective_status(p_status text, p_valid_to date, d date)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when d is null then null
    when p_status = '失効' then '失効'
    when p_valid_to is not null and p_valid_to <= d then '失効'
    else p_status
  end;
$$;

comment on function public.participant_effective_status(text, date, date) is
  'Effective participant status from (stored status, valid_to) on date d (B5, B13); null when d is null.';

revoke all on function public.participant_effective_status(text, date, date) from public, anon;
grant execute on function public.participant_effective_status(text, date, date) to authenticated, service_role;

-- Row form (0006): same signature, STRICT, owner and grants; now one call to the rule above.
create or replace function public.participant_effective_status(p public.participants, d date)
returns text
language sql
immutable
strict
set search_path = ''
as $$
  select public.participant_effective_status(p.status, p.valid_to, d);
$$;

-- 2. participants_effective without a whole-row reference ---------------------
-- Same columns, order and types as 0011 (CREATE OR REPLACE keeps its grants);
-- only effective_status changes, to the column-based form.
create or replace view public.participants_effective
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
  public.participant_effective_status(p.status, p.valid_to, d.reference_date) as effective_status,
  p.valid_to - d.reference_date as days_left
from public.participants p
cross join (select public.current_business_date() as reference_date) d;

-- 3. Column privileges ----------------------------------------------------------
-- REVOKE of the table-level SELECT also drops any column-level SELECT; INSERT/UPDATE
-- (table- or column-level) are separate privileges and stay as 0007 set them.
revoke select on table public.participants from public, anon, authenticated;

grant select (id, code, name, type, basis, basis_no, valid_from, valid_to, status,
              last_reason, created_at, updated_at)
  on table public.participants to authenticated;

-- 4. Authorized contact read (DEC-001) ------------------------------------------
-- SECURITY DEFINER so it can read the closed column; the role check is its own gate
-- (ROLE-005 / ROLE-009 see every participant row under the RLS policy anyway).
-- 42501 → 403 FORBIDDEN in lib/api/map-db-error.ts. null = no contact or no such id.
create or replace function public.participant_contact(p_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.has_role(array['ROLE-005', 'ROLE-009']) then
    raise exception using
      errcode = '42501',
      message = 'participant_contact: ROLE-005 or ROLE-009 required (DEC-001)';
  end if;
  return (select p.contact from public.participants p where p.id = p_id);
end;
$$;

comment on function public.participant_contact(uuid) is
  'F002 DEC-001: contact of one participant for ROLE-005 / ROLE-009, else 42501. The only client read path to contact.';

-- 0010 removed the global EXECUTE-to-PUBLIC default, so only this grant opens it.
revoke all on function public.participant_contact(uuid) from public, anon;
grant execute on function public.participant_contact(uuid) to authenticated;

-- PostgREST picks up the new RPC without waiting for its schema-cache refresh.
notify pgrst, 'reload schema';
