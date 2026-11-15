# Rollback notes — migrations 0014–0020

Migrations 0014–0020 are already applied to the Supabase project **Lab** (production-marked). They are
never edited after they are applied, so their rollback notes live here instead of in the files.

## Rules

- **Roll forward, never back.** A rollback is a NEW migration (`supabase/migrations/2026…_rollback_<what>.sql`)
  with the statements below, applied with `npm run db:push -- --dry-run` then `npm run db:push`.
  Never `supabase db reset`, never edit or delete an applied migration file.
- **App code first.** Each function below is called by an API route. Revert (or redeploy) the app
  code that calls it before you drop it, or the route answers 500.
- **Data stays.** 0014–0020 create functions only (no table, column, policy or sequence). Dropping a
  function removes the write/read path, not the rows written through it (lots, appraisals, trades,
  deliveries, delivery_records, reconciliations, business_days, audit_logs all remain).
- **Order.** Newest first (0020 → 0014). Inside a migration, drop the callers before the callees
  (e.g. `close_trade` and `eligible_buyers` before `is_eligible_buyer`).
- After the rollback migration add `notify pgrst, 'reload schema';` so PostgREST forgets the RPCs.

## Per migration

| Migration | Creates | Called by (revert first) | Rollback statements |
|---|---|---|---|
| 0020 `rpc_list_business_days` | `list_business_days(integer)` | `lib/reconciliation/reconciliation-queries.ts` `listBusinessDays` (GET `/api/business-days`) | `drop function public.list_business_days(integer);` — and restore the previous `listBusinessDays` (two SELECTs + `reconciliation_blockers` per 未締め day, commit before P7) |
| 0019 `record_appraisal_day_lock_guard` | Redefines `record_appraisal(uuid, text, text, uuid)` with the day-lock guard (R27) | POST `/api/lots/{id}/appraisals` | Re-run the `record_appraisal` block of **0014** (its `create or replace function public.record_appraisal …`, `comment on function`, `revoke` and `grant` statements). Warning: this re-opens R27 — appraisals on a 締め済み day succeed again. |
| 0018 `rpc_daily_report` | `daily_report(date)` | GET `/api/reports/daily` | `drop function public.daily_report(date);` |
| 0017 `rpc_reconciliation_and_day_lock` | `reconciliation_lines(date)`, `reconciliation_blockers(date)`, `build_reconciliation(date)`, `confirm_reconciliation(uuid, text)`, `lock_business_day(date)` | GET/POST `/api/reconciliations*`, `/api/business-days*`; `list_business_days` (0020) | Roll back 0020 first, then: `drop function public.lock_business_day(date); drop function public.confirm_reconciliation(uuid, text); drop function public.build_reconciliation(date); drop function public.reconciliation_blockers(date); drop function public.reconciliation_lines(date);` A day already locked stays 締め済み (the lock is one-way, BR-005). |
| 0016 `rpc_delivery_start_and_record` | `start_delivery(uuid)`, `record_delivery_piece(uuid, numeric)` | POST `/api/deliveries/{id}/start`, `/records`, `/complete` | `drop function public.record_delivery_piece(uuid, numeric); drop function public.start_delivery(uuid);` |
| 0015 `rpc_close_trade` | `is_eligible_buyer(text, text, date, date, date)`, `eligible_buyers(date)`, `close_trade(text, date, uuid, uuid, numeric, integer, timestamptz)` | POST `/api/trades/aitai`, `/seri`; GET `/api/trades/options` | `drop function public.close_trade(text, date, uuid, uuid, numeric, integer, timestamptz); drop function public.eligible_buyers(date); drop function public.is_eligible_buyer(text, text, date, date, date);` |
| 0014 `rpc_create_lot_record_appraisal` | `create_lot(uuid, text, uuid, uuid, text, numeric)`, `record_appraisal(uuid, text, text, uuid)` | POST `/api/lots`, `/api/lots/{id}/appraisals` | Roll back 0019 first, then: `drop function public.record_appraisal(uuid, text, text, uuid); drop function public.create_lot(uuid, text, uuid, uuid, text, numeric);` (`lot_code_seq` belongs to 0003 and stays.) |

## Check after a rollback

- `select proname from pg_proc where pronamespace = 'public'::regnamespace order by 1;` lists what is left.
- Run `supabase/checks/phase-02-checks.sql` (C10: no function executable by `anon`).
- Run `npm run test:api` against the app: a dropped RPC turns the matching rule tests red.
