-- 0010 · Fix for 0009's function half (forward-only; 0009 is already applied)
--
-- 0009 revoked EXECUTE on new functions "in schema public", but Postgres grants
-- EXECUTE to PUBLIC as a *global* default, and per-schema default privileges can
-- only add to global ones, never remove them. New functions in public therefore
-- stayed callable by anon/authenticated (verified live: has_function_privilege = true).
-- Revoking at the global level (no IN SCHEMA) removes it for every function that
-- postgres creates from now on. Existing functions keep their explicit grants
-- (0006, 0008); every P4-P6 RPC must `grant execute ... to authenticated` itself.
-- Objects created from the dashboard (supabase_admin) are not covered.
alter default privileges for role postgres
  revoke execute on functions from public;
