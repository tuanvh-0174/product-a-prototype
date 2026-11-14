-- 0008 · F008 audit_logs + audit_log_trigger on 9 tables
-- Sources: auditlog technical-spec A0, A1, ALG-001, §4.2; functional-spec FR-401..403,
-- FR-601, BR-001..003, DEC-001; gap-clarification B31-B34.

-- Append-only change log. No client can read or write it (B32): RLS on, no policy,
-- and every privilege revoked from anon/authenticated. Inspect it in the SQL editor.
create table public.audit_logs (
  id         bigint generated always as identity primary key,
  table_name text not null,
  row_id     text not null,
  action     text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  before     jsonb,
  after      jsonb,
  actor      uuid,
  at         timestamptz not null default now()
);

create index audit_logs_table_row_idx on public.audit_logs (table_name, row_id);

comment on table public.audit_logs is
  'F008 audit trail, written only by audit_log_trigger. actor null = seed / service role (BR-003).';
comment on column public.audit_logs.row_id is
  'Key columns of the changed row joined with ":" (BR-001): id; business_days → date; user_roles → user_id:role_code.';

alter table public.audit_logs enable row level security;
revoke all on table public.audit_logs from anon, authenticated;
revoke all on sequence public.audit_logs_id_seq from anon, authenticated;

-- AFTER INSERT/UPDATE/DELETE row trigger (ALG-001). Runs in the same transaction as
-- the change, so a failed log write rolls the change back (FR-401). SECURITY DEFINER
-- so it can insert into audit_logs whoever made the change (users, RPCs, seed).
-- actor = auth.uid() from the request JWT; null for seed / service role (FR-403, BR-003).
-- Trigger arguments name the key columns of the table; none means 'id' (BR-001).
-- A no-op UPDATE still logs one row (B33). Never attached to audit_logs (BR-002).
create or replace function public.audit_log_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row       jsonb;
  v_keys      text[];
  v_key       text;
  v_key_value text;
  v_parts     text[] := array[]::text[];
begin
  v_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_keys := case when tg_nargs > 0 then tg_argv else array['id'] end;

  foreach v_key in array v_keys loop
    v_key_value := v_row ->> v_key;
    if v_key_value is null then
      -- Key columns are primary-key columns, so null means the trigger is misconfigured.
      raise exception 'audit_log_trigger: key column "%" missing or null on table %', v_key, tg_table_name;
    end if;
    v_parts := v_parts || v_key_value;
  end loop;

  insert into public.audit_logs (table_name, row_id, action, before, after, actor)
  values (
    tg_table_name,
    array_to_string(v_parts, ':'),
    tg_op,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end,
    auth.uid()
  );

  return null; -- AFTER trigger: the return value is ignored
end;
$$;

comment on function public.audit_log_trigger() is
  'F008 A1: writes one audit_logs row per row change; TG_ARGV = key columns (default id).';

-- Only fired as a trigger; nobody calls it directly (firing does not need EXECUTE).
revoke all on function public.audit_log_trigger() from public, anon, authenticated;

-- The 9 audited tables (A1). Default key = id.
create trigger audit_participants
  after insert or update or delete on public.participants
  for each row execute function public.audit_log_trigger();

create trigger audit_lots
  after insert or update or delete on public.lots
  for each row execute function public.audit_log_trigger();

create trigger audit_appraisals
  after insert or update or delete on public.appraisals
  for each row execute function public.audit_log_trigger();

create trigger audit_trades
  after insert or update or delete on public.trades
  for each row execute function public.audit_log_trigger();

create trigger audit_deliveries
  after insert or update or delete on public.deliveries
  for each row execute function public.audit_log_trigger();

create trigger audit_delivery_records
  after insert or update or delete on public.delivery_records
  for each row execute function public.audit_log_trigger();

create trigger audit_reconciliations
  after insert or update or delete on public.reconciliations
  for each row execute function public.audit_log_trigger();

-- Tables without an id column (B31): business_days → date, user_roles → user_id:role_code.
create trigger audit_business_days
  after insert or update or delete on public.business_days
  for each row execute function public.audit_log_trigger('date');

create trigger audit_user_roles
  after insert or update or delete on public.user_roles
  for each row execute function public.audit_log_trigger('user_id', 'role_code');
