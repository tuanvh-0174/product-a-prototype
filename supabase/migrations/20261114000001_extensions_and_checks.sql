-- 0001 · Preflight and shared helpers (Phase 2)
--
-- No extension is needed: gen_random_uuid() is built into Postgres 13+.
-- Value sets (statuses, kinds, role codes) are CHECK constraints on each table
-- (0002-0005) instead of enum types, so later phases can extend them with a
-- plain ALTER TABLE.
--
-- Convention for every function in this project:
--   * `set search_path = ''` and fully qualified names (no search_path hijack);
--   * `revoke ... from public, anon`, then grant only what callers need.

-- Fail fast when applied to something that is not a Supabase Postgres 13+.
do $$
begin
  if current_setting('server_version_num')::int < 130000 then
    raise exception 'Postgres 13+ is required (gen_random_uuid)';
  end if;
  if to_regprocedure('auth.uid()') is null then
    raise exception 'auth.uid() is missing: apply these migrations to a Supabase database';
  end if;
  if not exists (select 1 from pg_roles where rolname = 'anon')
     or not exists (select 1 from pg_roles where rolname = 'authenticated') then
    raise exception 'Supabase roles anon/authenticated are missing';
  end if;
end;
$$;

-- BEFORE UPDATE trigger: keeps updated_at server-side (optimistic locking in
-- F002 compares it, so clients must never be the source of this value).
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Trigger functions are never called directly; firing does not need EXECUTE.
revoke all on function public.set_updated_at() from public, anon, authenticated;
