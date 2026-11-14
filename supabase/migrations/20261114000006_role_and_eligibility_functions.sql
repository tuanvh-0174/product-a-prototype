-- 0006 · has_role (F001) and participant_effective_status (F002, B13)
-- Sources: architecture §4, permissions §4-§5, gap-clarification A3, B5, B13.

-- True when the caller (auth.uid()) holds at least one of p_roles with status 付与.
-- SECURITY DEFINER so RLS policies on any table — user_roles included — can call it
-- without recursing into user_roles' own policy (A3). It only ever reveals the
-- caller's own roles. No session (auth.uid() null) or null p_roles → false.
create or replace function public.has_role(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.status = '付与'
      and ur.role_code = any (p_roles)
  );
$$;

comment on function public.has_role(text[]) is
  'True when the current user has any of the given roles with status 付与 (BR-001). Used by RLS and business RPCs.';

revoke all on function public.has_role(text[]) from public, anon;
grant execute on function public.has_role(text[]) to authenticated, service_role;

-- Effective participant status on date d (B13), the single source shared by the
-- F002 API and close_trade (P5):
--   失効 when stored status is 失効, or when valid_to is set and valid_to <= d
--   (the valid_to day itself is already blocked, B5); otherwise the stored status.
-- Eligibility to trade additionally needs valid_from <= d and a buyer type
-- (close_trade's job, not this function's).
-- Pure function of its arguments: it reads no table, so it runs as the caller
-- (SECURITY INVOKER) — definer rights would add privilege without any use.
-- STRICT: a null date yields null, which never equals '有効' (fails closed).
create or replace function public.participant_effective_status(p public.participants, d date)
returns text
language sql
immutable
strict
set search_path = ''
as $$
  select case
    when p.status = '失効' then '失効'
    when p.valid_to is not null and p.valid_to <= d then '失効'
    else p.status
  end;
$$;

comment on function public.participant_effective_status(public.participants, date) is
  'Effective status of a participant on date d: 失効 if stored 失効 or valid_to <= d (B5), else stored status (B13).';

revoke all on function public.participant_effective_status(public.participants, date) from public, anon;
grant execute on function public.participant_effective_status(public.participants, date) to authenticated, service_role;
