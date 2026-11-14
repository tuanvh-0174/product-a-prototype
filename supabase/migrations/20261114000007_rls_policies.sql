-- 0007 · Row Level Security, table privileges and policies
-- Sources: permissions.md §3 (matrix) / §4 (layer 3), feature specs §4.2 RLS notes,
-- gap-clarification A2, A3, B17, C1, C2. audit_logs is handled in 0008.
--
-- Model:
--   * RLS on every table. anon has no table privilege at all (every API needs a session).
--   * authenticated may SELECT; the policies below decide which rows, by role.
--   * No INSERT/UPDATE/DELETE on business tables: every business write goes through a
--     SECURITY DEFINER RPC that checks has_role() itself (A3, C2; P4-P6).
--   * Master-data exceptions written directly by API routes under the user session:
--     participants (ROLE-005), user_roles (ROLE-007, never own rows), profiles.display_name
--     (ROLE-007). Column-level grants pin which columns those writes may touch.
--   * Policies call has_role() (SECURITY DEFINER) and never query user_roles directly,
--     so evaluating a policy cannot recurse into user_roles' own policy.
--   * Calls are wrapped in (select ...) so Postgres evaluates them once per statement.

-- 1. RLS on every table -----------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.user_roles        enable row level security;
alter table public.participants      enable row level security;
alter table public.items             enable row level security;
alter table public.package_types     enable row level security;
alter table public.units             enable row level security;
alter table public.record_candidates enable row level security;
alter table public.lots              enable row level security;
alter table public.appraisals        enable row level security;
alter table public.trades            enable row level security;
alter table public.deliveries        enable row level security;
alter table public.delivery_records  enable row level security;
alter table public.business_days     enable row level security;
alter table public.reconciliations   enable row level security;

-- 2. Table privileges (explicit, so they do not depend on project defaults) --
revoke all on table
  public.profiles, public.user_roles, public.participants,
  public.items, public.package_types, public.units, public.record_candidates,
  public.lots, public.appraisals, public.trades, public.deliveries, public.delivery_records,
  public.business_days, public.reconciliations
from anon, authenticated;

grant select on table
  public.profiles, public.user_roles, public.participants,
  public.items, public.package_types, public.units, public.record_candidates,
  public.lots, public.appraisals, public.trades, public.deliveries, public.delivery_records,
  public.business_days, public.reconciliations
to authenticated;

-- F002 A3/A4/A5: code and type are fixed after creation (FR-001), id/created_at are
-- server-set, updated_at is rewritten by the participants_set_updated_at trigger.
grant insert (code, name, type, basis, basis_no, valid_from, valid_to, status, contact, last_reason)
  on table public.participants to authenticated;
grant update (name, basis_no, valid_from, valid_to, status, contact, last_reason, updated_at)
  on table public.participants to authenticated;
-- F001 A6 (grant) / A7 (suspend, reactivate): only the status changes after insert.
grant insert (user_id, role_code, status), update (status) on table public.user_roles to authenticated;
-- F001 A9: only the display name is editable; email is not (A9 Rule).
grant update (display_name) on table public.profiles to authenticated;

-- Seed script and F001 A8 use the service role (bypasses RLS, still needs privileges).
grant select, insert, update on table public.profiles, public.user_roles to service_role;

-- Code sequences are used only inside SECURITY DEFINER RPCs.
revoke all on sequence public.lot_code_seq, public.trade_code_seq from anon, authenticated;

-- 3. Policies ---------------------------------------------------------------
-- F001: every signed-in user reads display names (B17: recorded_by, closed_by, ...).
create policy profiles_select_signed_in on public.profiles
  for select to authenticated
  using (true);

create policy profiles_update_by_sysadmin on public.profiles
  for update to authenticated
  using ((select public.has_role(array['ROLE-007'])))
  with check ((select public.has_role(array['ROLE-007'])));

-- F001: own rows (requireRole, /api/me) + account readers ROLE-007 / ROLE-009 (BR-002).
create policy user_roles_select_self_or_account_readers on public.user_roles
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.has_role(array['ROLE-007', 'ROLE-009']))
  );

-- BR-002 only ROLE-007 writes; BR-004 never on own rows (no self-escalation or self-lockout).
create policy user_roles_insert_by_sysadmin_not_self on public.user_roles
  for insert to authenticated
  with check ((select public.has_role(array['ROLE-007'])) and user_id <> (select auth.uid()));

create policy user_roles_update_by_sysadmin_not_self on public.user_roles
  for update to authenticated
  using ((select public.has_role(array['ROLE-007'])) and user_id <> (select auth.uid()))
  with check ((select public.has_role(array['ROLE-007'])) and user_id <> (select auth.uid()));

-- F002: ROLE-003/004/005/009 read the registry. ROLE-001/002 read wholesalers only:
-- F003 A1 (lot masters) and A2 (lot list) show the 卸売業者 of each lot.
create policy participants_select_by_role on public.participants
  for select to authenticated
  using (
    (select public.has_role(array['ROLE-003', 'ROLE-004', 'ROLE-005', 'ROLE-009']))
    or (type = '卸売業者' and (select public.has_role(array['ROLE-001', 'ROLE-002'])))
  );

-- F002: only ROLE-005 registers and edits; no DELETE policy (BR-008).
create policy participants_insert_by_role_005 on public.participants
  for insert to authenticated
  with check ((select public.has_role(array['ROLE-005'])));

create policy participants_update_by_role_005 on public.participants
  for update to authenticated
  using ((select public.has_role(array['ROLE-005'])))
  with check ((select public.has_role(array['ROLE-005'])));

-- F003: masters, lots and appraisals are read by ROLE-001..005 and ROLE-009.
create policy items_select_by_lot_roles on public.items
  for select to authenticated
  using ((select public.has_role(array['ROLE-001', 'ROLE-002', 'ROLE-003', 'ROLE-004', 'ROLE-005', 'ROLE-009'])));

create policy package_types_select_by_lot_roles on public.package_types
  for select to authenticated
  using ((select public.has_role(array['ROLE-001', 'ROLE-002', 'ROLE-003', 'ROLE-004', 'ROLE-005', 'ROLE-009'])));

create policy units_select_by_lot_roles on public.units
  for select to authenticated
  using ((select public.has_role(array['ROLE-001', 'ROLE-002', 'ROLE-003', 'ROLE-004', 'ROLE-005', 'ROLE-009'])));

create policy record_candidates_select_by_lot_roles on public.record_candidates
  for select to authenticated
  using ((select public.has_role(array['ROLE-001', 'ROLE-002', 'ROLE-003', 'ROLE-004', 'ROLE-005', 'ROLE-009'])));

create policy lots_select_by_lot_roles on public.lots
  for select to authenticated
  using ((select public.has_role(array['ROLE-001', 'ROLE-002', 'ROLE-003', 'ROLE-004', 'ROLE-005', 'ROLE-009'])));

create policy appraisals_select_by_lot_roles on public.appraisals
  for select to authenticated
  using ((select public.has_role(array['ROLE-001', 'ROLE-002', 'ROLE-003', 'ROLE-004', 'ROLE-005', 'ROLE-009'])));

-- F004/F005: trades, deliveries and pieces are read by ROLE-003/004/005/009.
-- ROLE-004 reads trades because the delivery list/detail joins them (F005 A1/A2);
-- the /api/trades route itself still admits only ROLE-003/005/009.
create policy trades_select_by_trade_roles on public.trades
  for select to authenticated
  using ((select public.has_role(array['ROLE-003', 'ROLE-004', 'ROLE-005', 'ROLE-009'])));

create policy deliveries_select_by_trade_roles on public.deliveries
  for select to authenticated
  using ((select public.has_role(array['ROLE-003', 'ROLE-004', 'ROLE-005', 'ROLE-009'])));

create policy delivery_records_select_by_trade_roles on public.delivery_records
  for select to authenticated
  using ((select public.has_role(array['ROLE-003', 'ROLE-004', 'ROLE-005', 'ROLE-009'])));

-- F006: every business role needs the day list to find the current business date
-- (latest 未締め, B1) and the lock flag; ROLE-007 (accounts only) does not.
create policy business_days_select_by_business_roles on public.business_days
  for select to authenticated
  using ((select public.has_role(array[
    'ROLE-001', 'ROLE-002', 'ROLE-003', 'ROLE-004', 'ROLE-005', 'ROLE-008', 'ROLE-009'])));

-- F006/F007: reconciliation sheets are read by ROLE-005/008/009.
create policy reconciliations_select_by_reconciliation_roles on public.reconciliations
  for select to authenticated
  using ((select public.has_role(array['ROLE-005', 'ROLE-008', 'ROLE-009'])));
