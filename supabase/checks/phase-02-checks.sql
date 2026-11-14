-- supabase/checks/phase-02-checks.sql · Phase 2 success criteria as runnable SQL
--
-- Run in the Supabase SQL editor (as postgres) after: migrations → npm run seed:users → seed.sql.
-- ONE transaction ending in ROLLBACK: nothing is kept. Each block raises 'FAIL Cn: ...'
-- (the run stops there) or a 'PASS Cn' notice. Demo users are impersonated with
-- `set local role authenticated` + request.jwt.claims (what auth.uid() reads, as PostgREST does).

begin;

-- C1 · RLS is on for every table in public.
do $$
declare v_tables text;
begin
  select string_agg(c.relname, ', ' order by c.relname) into v_tables
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity;
  if v_tables is not null then raise exception 'FAIL C1: RLS off on %', v_tables; end if;
  raise notice 'PASS C1: RLS on for every public table';
end $$;

-- C2 · Every SECURITY DEFINER function pins search_path; anon can execute no public function.
do $$
declare v_bad text;
begin
  select string_agg(p.oid::regprocedure::text, ', ') into v_bad
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prosecdef
    and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) cfg where cfg like 'search_path=%');
  if v_bad is not null then raise exception 'FAIL C2: SECURITY DEFINER without search_path: %', v_bad; end if;

  select string_agg(p.oid::regprocedure::text, ', ') into v_bad
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute');
  if v_bad is not null then raise exception 'FAIL C2: executable by anon: %', v_bad; end if;
  raise notice 'PASS C2: definer functions pin search_path; anon executes nothing';
end $$;

-- C3 · Privileges: anon nothing; authenticated writes only participants / user_roles /
-- profiles (column-limited, never DELETE); audit_logs closed to clients (B32).
do $$
declare v_bad text;
begin
  select string_agg(c.relname, ', ') into v_bad
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
    and (has_table_privilege('anon', c.oid, 'select, insert, update, delete, truncate')
         or has_any_column_privilege('anon', c.oid, 'select, insert, update'));
  if v_bad is not null then raise exception 'FAIL C3: anon has privileges on %', v_bad; end if;

  select string_agg(c.relname, ', ') into v_bad
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
    and (has_table_privilege('authenticated', c.oid, 'delete, truncate')
         or (c.relname not in ('participants', 'user_roles', 'profiles')
             and has_any_column_privilege('authenticated', c.oid, 'insert, update')));
  if v_bad is not null then raise exception 'FAIL C3: authenticated may write %', v_bad; end if;

  if has_any_column_privilege('authenticated', 'public.audit_logs', 'select, insert, update') then
    raise exception 'FAIL C3: authenticated has privileges on audit_logs';
  end if;
  if has_column_privilege('authenticated', 'public.participants', 'code', 'update')
     or has_column_privilege('authenticated', 'public.profiles', 'email', 'update')
     or has_column_privilege('authenticated', 'public.user_roles', 'role_code', 'update') then
    raise exception 'FAIL C3: an immutable column is updatable by authenticated';
  end if;
  raise notice 'PASS C3: table and column privileges as designed';
end $$;

-- C4 · participant_effective_status (B5, B13): 失効 from the valid_to day itself.
do $$
declare v_rows integer; v_bad integer; v_today date;
begin
  select count(*),
         count(*) filter (where public.participant_effective_status(p, p.valid_to) <> '失効'
                             or public.participant_effective_status(p, p.valid_to - 1) <> p.status)
  into v_rows, v_bad
  from public.participants p
  where p.valid_to is not null and p.status in ('有効', '一時停止');
  if v_rows = 0 then raise exception 'FAIL C4: no participant with valid_to (run seed.sql first)'; end if;
  if v_bad > 0 then raise exception 'FAIL C4: % rows not 失効 on valid_to / not stored status the day before', v_bad; end if;

  -- Seeded B0203 has valid_to = current business day (latest 未締め, B1).
  v_today := (select max(date) from public.business_days where status = '未締め');
  if (select public.participant_effective_status(p, v_today) from public.participants p where code = 'B0203') <> '失効' then
    raise exception 'FAIL C4: B0203 (valid_to = %) is not 失効 today', v_today;
  end if;
  raise notice 'PASS C4: % rows checked; B0203 is 失効 on %', v_rows, v_today;
end $$;

-- C5 · anon (no session) reads nothing.
set local role anon;
do $$
begin
  begin
    perform 1 from public.participants limit 1;
    raise exception 'FAIL C5: anon can read participants';
  exception when insufficient_privilege then null;
  end;
  raise notice 'PASS C5: anon denied';
end $$;
reset role;

-- C6 · ROLE-001 (lot intake): reads lots and wholesalers only; no trades; no audit; no direct writes.
select set_config('request.jwt.claims', json_build_object('role', 'authenticated',
  'sub', (select id from public.profiles where email = 'role001@demo.local'))::text, true);
set local role authenticated;
do $$
begin
  if not public.has_role(array['ROLE-001']) or public.has_role(array['ROLE-003']) then
    raise exception 'FAIL C6: has_role is wrong for the ROLE-001 user';
  end if;
  if (select count(*) from public.trades) <> 0 then raise exception 'FAIL C6: ROLE-001 sees trades'; end if;
  if (select count(*) from public.lots) = 0 then raise exception 'FAIL C6: ROLE-001 cannot see lots'; end if;
  if exists (select 1 from public.participants where type <> '卸売業者') then
    raise exception 'FAIL C6: ROLE-001 sees participants other than 卸売業者';
  end if;
  begin
    perform 1 from public.audit_logs limit 1;
    raise exception 'FAIL C6: authenticated can read audit_logs';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.lots set available_qty = available_qty;
    raise exception 'FAIL C6: authenticated can update lots directly';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.participants (code, name, type, basis, valid_from) values ('X1', 'x', '買出人', '登録', current_date);
    raise exception 'FAIL C6: ROLE-001 can insert participants';
  exception when insufficient_privilege then null; -- RLS WITH CHECK violation is 42501 too
  end;
  raise notice 'PASS C6: ROLE-001 limited as designed';
end $$;
reset role;

-- C7 · ROLE-005 updates a participant → exactly one audit row with before/after and actor.
select set_config('request.jwt.claims', json_build_object('role', 'authenticated',
  'sub', (select id from public.profiles where email = 'role005@demo.local'))::text, true);
set local role authenticated;
update public.participants set last_reason = last_reason where code = 'W001'; -- no-op still logs (B33)
reset role;
do $$
declare v_count integer; v_ok boolean;
begin
  select count(*), bool_and(a.action = 'UPDATE' and a.before is not null and a.after is not null
                            and a.actor = (select id from public.profiles where email = 'role005@demo.local'))
  into v_count, v_ok
  from public.audit_logs a
  where a.table_name = 'participants' and a.at = now()   -- now() = this transaction
    and a.row_id = (select id::text from public.participants where code = 'W001');
  if v_count <> 1 or not v_ok then raise exception 'FAIL C7: expected 1 audit row with before/after/actor, got %', v_count; end if;
  raise notice 'PASS C7: participant update audited with actor ROLE-005';
end $$;

-- C8 · ROLE-007: never its own roles (BR-004); suspending ROLE-003 removes access at once (§5).
select set_config('request.jwt.claims', json_build_object('role', 'authenticated',
  'sub', (select id from public.profiles where email = 'role007@demo.local'))::text, true);
set local role authenticated;
do $$
declare v_rows integer;
begin
  update public.user_roles set status = '停止' where user_id = auth.uid();
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'FAIL C8: ROLE-007 changed its own role'; end if;
  update public.user_roles set status = '停止'
  where role_code = 'ROLE-003' and user_id = (select id from public.profiles where email = 'role003@demo.local');
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then raise exception 'FAIL C8: ROLE-007 could not suspend ROLE-003'; end if;
end $$;
select set_config('request.jwt.claims', json_build_object('role', 'authenticated',
  'sub', (select id from public.profiles where email = 'role003@demo.local'))::text, true);
do $$
begin
  if public.has_role(array['ROLE-003']) or (select count(*) from public.trades) <> 0 then
    raise exception 'FAIL C8: suspended ROLE-003 still has access';
  end if;
end $$;
reset role;

-- C9 · Audit row_id keys (BR-001, B31): user_roles → user_id:role_code, business_days → date.
-- Without JWT claims (like seed / SQL editor) the actor is null (BR-003).
select set_config('request.jwt.claims', '', true);
update public.business_days set status = status where date = (select max(date) from public.business_days);
do $$
begin
  if not exists (select 1 from public.audit_logs where table_name = 'user_roles' and at = now()
                 and row_id = (select id::text from public.profiles where email = 'role003@demo.local') || ':ROLE-003') then
    raise exception 'FAIL C9: user_roles row_id is not user_id:role_code';
  end if;
  if not exists (select 1 from public.audit_logs where table_name = 'business_days' and at = now() and actor is null
                 and row_id = (select max(date)::text from public.business_days)) then
    raise exception 'FAIL C9: business_days row_id is not the date (or actor not null without a session)';
  end if;
  raise notice 'PASS C8/C9: self-change blocked, suspension immediate, audit keys correct';
end $$;

-- C10 · Default privileges (0009, 0010): a new table or function created by postgres in
-- public is NOT readable/executable by anon or authenticated until granted explicitly.
reset role;
create table public.c10_probe_table (id int);
create function public.c10_probe_function() returns int language sql as $$ select 1 $$;
do $$
declare v_fail text := '';
begin
  if has_table_privilege('anon', 'public.c10_probe_table', 'select') then v_fail := v_fail || ' anon-table'; end if;
  if has_table_privilege('authenticated', 'public.c10_probe_table', 'select') then v_fail := v_fail || ' authenticated-table'; end if;
  if has_function_privilege('anon', 'public.c10_probe_function()', 'execute') then v_fail := v_fail || ' anon-function'; end if;
  if has_function_privilege('authenticated', 'public.c10_probe_function()', 'execute') then v_fail := v_fail || ' authenticated-function'; end if;
  if v_fail <> '' then raise exception 'FAIL C10: new objects exposed by default (current_user=%):%', current_user, v_fail; end if;
  raise notice 'PASS C10: new tables and functions are private by default';
end $$;

-- Listings to read (not asserted): policies, then functions with definer flag and config.
select tablename, policyname, cmd, roles, qual, with_check from pg_policies where schemaname = 'public' order by 1, 2;
select oid::regprocedure as function, prosecdef as security_definer, proconfig as config
from pg_proc where pronamespace = 'public'::regnamespace order by 1;

rollback;
