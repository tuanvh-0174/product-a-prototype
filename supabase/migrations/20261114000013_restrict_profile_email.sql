-- 0013 · F001 `profiles.email` closed at the column level (Phase 3 tempering fix; forward-only)
-- Sources: authroleaccess technical-spec A4/A5 (email only for ROLE-007 / ROLE-009), gap-clarification B17.
--
-- 0007 granted SELECT on the whole profiles table and 0009 only narrowed the ROWS, so every
-- active user (ROLE-001..005, 008 included) could read every email straight from PostgREST
-- (`profiles?select=email`). Same pattern as 0012 (participants.contact):
--   1. SELECT stays for authenticated on every column except `email`. UPDATE (display_name)
--      from 0007 and the service_role grants (seed script, A8 insert) are separate privileges
--      and untouched. No policy, view or function references profiles.email or a whole
--      profiles row (checked against 0001..0012), so nothing else needs rewriting.
--   2. account_emails(p_ids) is the only client read path to `email`, for ROLE-007 / ROLE-009.
-- Rule for later phases: as authenticated, never read profiles as a whole row — no
-- `select=*`, no `profiles(*)` embeds. List columns.

-- 1. Column privileges ----------------------------------------------------------
-- REVOKE of the table-level SELECT also drops any column-level SELECT.
revoke select on table public.profiles from public, anon, authenticated;

grant select (id, display_name, status, created_at) on table public.profiles to authenticated;

-- 2. Authorized email read --------------------------------------------------------
-- One function for both screens without N+1: A4 (list) passes null = all accounts
-- (a few dozen rows, no pagination), A5 (detail) and the A9 response pass one id.
-- SECURITY DEFINER so it can read the closed column; the role check is its own gate.
-- 42501 → 403 FORBIDDEN in lib/api/map-db-error.ts. Unknown ids simply yield no row.
create or replace function public.account_emails(p_ids uuid[] default null)
returns table (id uuid, email text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.has_role(array['ROLE-007', 'ROLE-009']) then
    raise exception using
      errcode = '42501',
      message = 'account_emails: ROLE-007 or ROLE-009 required (B17)';
  end if;
  return query
    select p.id, p.email
    from public.profiles p
    where p_ids is null or p.id = any (p_ids);
end;
$$;

comment on function public.account_emails(uuid[]) is
  'F001 B17: emails of the given accounts (null = all) for ROLE-007 / ROLE-009, else 42501. The only client read path to profiles.email.';

-- 0010 removed the global EXECUTE-to-PUBLIC default, so only this grant opens it.
revoke all on function public.account_emails(uuid[]) from public, anon;
grant execute on function public.account_emails(uuid[]) to authenticated;

-- PostgREST picks up the new RPC without waiting for its schema-cache refresh.
notify pgrst, 'reload schema';
