-- 0009 · Review fixes for Phase 2 (forward-only; 0007 is already applied)
-- Sources: permissions.md §5 (only 付与 roles count), P2 review findings M1 and M3.

-- M1: profiles were readable by any session, including users whose roles are all
-- 停止 (they could list every email through PostgREST). Display names (B17) are
-- for active users only, so require at least one 付与 role.
drop policy if exists profiles_select_signed_in on public.profiles;

create policy profiles_select_active_users on public.profiles
  for select to authenticated
  using ((select public.has_role(array[
    'ROLE-001', 'ROLE-002', 'ROLE-003', 'ROLE-004',
    'ROLE-005', 'ROLE-007', 'ROLE-008', 'ROLE-009'])));

-- M3: Supabase grants new tables, sequences and functions in public to anon and
-- authenticated by default. Turn that off so a later migration that forgets RLS or
-- a revoke exposes nothing: every grant from P3 on must be written explicitly
-- (business RPCs: `grant execute ... to authenticated`).
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;
