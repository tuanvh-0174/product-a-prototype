-- 0002 · F001 profiles + user_roles, F002 participants
-- Sources: authroleaccess technical-spec §4.2, participantregistry technical-spec
-- §4.2 / DISC-001 / BR-001..003, gap-clarification B8, B13-B17.
-- RLS, grants and policies for every table live in 0007.

-- F001: one profile per auth user (id = auth.users.id). email is a copy of the
-- login email (B17) so account screens can list it without reading auth.users.
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (btrim(display_name) <> ''),
  email        text not null unique,
  status       text not null default 'active' check (status in ('active')),
  created_at   timestamptz not null default now()
);

comment on table public.profiles is
  'F001 user profile. Created by the Auth admin API flow (A8, seed script); display_name readable by every signed-in user (B17).';

-- F001: role assignment. One row per (user, role) (BR-003); effective roles are
-- the 付与 rows (BR-001). ROLE-006 / ROLE-010 are not grantable (B8).
create table public.user_roles (
  user_id   uuid not null references public.profiles (id) on delete cascade,
  role_code text not null check (role_code in (
              'ROLE-001', 'ROLE-002', 'ROLE-003', 'ROLE-004',
              'ROLE-005', 'ROLE-007', 'ROLE-008', 'ROLE-009')),
  status    text not null default '付与' check (status in ('付与', '停止')),
  primary key (user_id, role_code)
);

comment on table public.user_roles is
  'F001 roles. Effective role = status 付与, read from the DB on every request (no JWT claim).';

-- F002: participant registry. Stored status is the last explicit decision;
-- the effective status at a date comes from participant_effective_status (0006).
create table public.participants (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (btrim(code) <> ''),
  name        text not null check (btrim(name) <> ''),
  type        text not null check (type in ('卸売業者', '仲卸', '売買参加者', '買出人')),
  basis       text not null check (basis in ('市場登録', '許可', '承認', '登録')),
  basis_no    text,
  valid_from  date not null,
  valid_to    date,
  status      text not null default '有効' check (status in ('有効', '一時停止', '失効')),
  contact     text,
  last_reason text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- BR-001: basis is derived from type, never mixed.
  constraint participants_basis_matches_type check (
    (type, basis) in (
      ('卸売業者', '市場登録'), ('仲卸', '許可'), ('売買参加者', '承認'), ('買出人', '登録'))),
  -- BR-002: basis_no and valid_to are required for 仲卸 / 売買参加者.
  constraint participants_required_fields_by_type check (
    type not in ('仲卸', '売買参加者') or (basis_no is not null and valid_to is not null)),
  -- BR-002: valid_to must be after valid_from (null = no end).
  constraint participants_valid_range check (valid_to is null or valid_to > valid_from)
);

comment on table public.participants is
  'F002 participant registry. Written by ROLE-005 only (RLS in 0007); no DELETE path (BR-008).';

create trigger participants_set_updated_at
  before update on public.participants
  for each row execute function public.set_updated_at();
