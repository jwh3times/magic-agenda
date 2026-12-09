-- Daily Agenda foundation (#770).
--
-- The Daily Agenda is an email an Account elects to receive once per local day, at an hour it
-- chooses, listing the not-Completed Tasks that would remind it which are scheduled for that day
-- or already Overdue. It is not a Reminder: it never touches the Reminder ledger or push delivery.
--
-- This release is additive and ships before any client writes the new column. The Settings
-- control that writes it is a later release (a client sending a column the database lacks gets
-- `400 PGRST204` on every write).

-- ---------------------------------------------------------------------------
-- Account preference
-- ---------------------------------------------------------------------------

-- NULL is off. Otherwise the whole hour, in the Account's Timezone, that the Daily Agenda is sent.
alter table public.user_settings
  add column daily_agenda_hour smallint,
  add constraint user_settings_daily_agenda_hour_range
    check (daily_agenda_hour between 0 and 23);

-- Same reason as Reminders: a server cannot follow a browser's zone, so the Daily Agenda can only
-- be on once the Account has chosen a concrete IANA Timezone. `create or replace` keeps the
-- function's reviewed ACL (owner only) and its trigger.
create or replace function public.enforce_reminder_preferences()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (new.reminder_lead_minutes is not null or new.daily_agenda_hour is not null)
     and not exists (
       select 1
         from pg_catalog.pg_timezone_names
        where name = new.timezone
     ) then
    raise check_violation using
      constraint = case
        when new.reminder_lead_minutes is not null then 'user_settings_reminder_timezone'
        else 'user_settings_daily_agenda_timezone'
      end,
      message = 'reminders and the Daily Agenda require a concrete IANA timezone';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Who a Task concerns: one rule for Reminders and the Daily Agenda
-- ---------------------------------------------------------------------------

-- The rule `reminder_candidate_rows` carried inline since #441: on a Board with one current
-- member, every Task; on a Board with more, a Task concerns its Assignee, or — unassigned — the
-- members who opted in for that Board (`remind_unassigned`). Both candidate queries call it, so
-- the Daily Agenda can never disagree with Reminders about who a Task belongs to.
--
-- Invoker rights: its only callers are the two `security definer` candidate functions, whose
-- owner it runs as. No API role may call it.
create function app_private.task_concerns_member(
  p_board_id uuid,
  p_membership_id uuid,
  p_account_id uuid,
  p_remind_unassigned boolean,
  p_assignee_account_id uuid
)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(p_assignee_account_id = p_account_id, false)
      or (p_assignee_account_id is null and p_remind_unassigned)
      or not exists (
        select 1 from public.board_memberships other
         where other.board_id = p_board_id
           and other.ended_at is null
           and other.id <> p_membership_id
      );
$$;

revoke all on function app_private.task_concerns_member(uuid, uuid, uuid, boolean, uuid)
  from public, anon, authenticated, service_role;

-- Same columns, same rows as 20260927160000; the targeting predicate now lives in one place.
create or replace function public.reminder_candidate_rows()
returns table (
  account_id uuid,
  timezone text,
  lead_minutes int,
  board_id uuid,
  task_id uuid,
  task_title text,
  task_day text,
  task_at_time text,
  task_status text,
  recur_freq text,
  recur_parent_id uuid,
  task_updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    settings.user_id,
    settings.timezone,
    settings.reminder_lead_minutes,
    membership.board_id,
    task.id,
    task.title,
    task.day::text,
    case when task.at_time is null then null else pg_catalog.to_char(task.at_time, 'HH24:MI') end,
    task.status,
    task.recur_freq,
    task.recur_parent_id,
    task.updated_at
  from public.user_settings settings
  join public.board_memberships membership
    on membership.account_id = settings.user_id
   and membership.ended_at is null
  join public.tasks task on task.board_id = membership.board_id
  where settings.reminder_lead_minutes is not null
    and settings.timezone is not null
    and task.day is not null
    and app_private.task_concerns_member(
      membership.board_id,
      membership.id,
      membership.account_id,
      membership.remind_unassigned,
      task.assignee_account_id
    );
$$;

-- ---------------------------------------------------------------------------
-- Daily Agenda candidates
-- ---------------------------------------------------------------------------

-- One row per (Account, Task) the Daily Agenda could list, and one row with null Task columns for
-- an opted-in Account that has none, so the sender can record its empty day. Only Accounts with a
-- confirmed sign-in address are offered: mail never goes to an address nobody proved they own.
--
-- The SQL drops what can never be listed (Inbox, Completed, Series definitions, and days after
-- tomorrow in UTC, which is no Account's today); the sender's planner decides the rest in the
-- Account's Timezone. `service_role` only: the rows carry email addresses and Task titles.
create function public.daily_agenda_candidate_rows()
returns table (
  account_id uuid,
  email text,
  timezone text,
  agenda_hour int,
  board_id uuid,
  board_name text,
  task_id uuid,
  task_title text,
  task_day text,
  task_at_time text,
  task_status text,
  recur_freq text,
  recur_parent_id uuid,
  task_order int
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    settings.user_id,
    account.email::text,
    settings.timezone,
    settings.daily_agenda_hour::int,
    candidate.board_id,
    candidate.board_name,
    candidate.task_id,
    candidate.task_title,
    candidate.task_day,
    candidate.task_at_time,
    candidate.task_status,
    candidate.recur_freq,
    candidate.recur_parent_id,
    candidate.task_order
  from public.user_settings settings
  join auth.users account on account.id = settings.user_id
  left join lateral (
    select
      board.id as board_id,
      board.name as board_name,
      task.id as task_id,
      task.title as task_title,
      task.day::text as task_day,
      case when task.at_time is null then null
           else pg_catalog.to_char(task.at_time, 'HH24:MI') end as task_at_time,
      task.status as task_status,
      task.recur_freq,
      task.recur_parent_id,
      task.order_index as task_order
    from public.board_memberships membership
    join public.boards board on board.id = membership.board_id
    join public.tasks task on task.board_id = membership.board_id
    where membership.account_id = settings.user_id
      and membership.ended_at is null
      and task.day is not null
      and task.status <> 'done'
      and not (task.recur_freq <> 'none' and task.recur_parent_id is null)
      and task.day <= (pg_catalog.now() at time zone 'UTC')::date + 1
      and app_private.task_concerns_member(
        membership.board_id,
        membership.id,
        membership.account_id,
        membership.remind_unassigned,
        task.assignee_account_id
      )
  ) candidate on true
  where settings.daily_agenda_hour is not null
    and settings.timezone is not null
    and account.email is not null
    and account.email_confirmed_at is not null
    and account.deleted_at is null;
$$;

revoke all on function public.daily_agenda_candidate_rows()
  from public, anon, authenticated, service_role;
grant execute on function public.daily_agenda_candidate_rows() to service_role;

-- ---------------------------------------------------------------------------
-- Server-owned delivery ledger
-- ---------------------------------------------------------------------------

-- One row per Account × local date: the unique key is what holds the Daily Agenda to once a day,
-- whatever happens to the hour or the scheduler. A row ends as sent, or skipped with its reason:
-- `empty` (nothing to list), `ineligible` (turned off before it went), `late` (its window closed
-- while it was pending), or `failed` (the provider refused, or retries ran out).
create table public.daily_agenda_deliveries (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth.users (id) on delete cascade,
  local_date date not null,
  window_opens_at timestamptz not null,
  window_closes_at timestamptz not null,
  claim_token uuid,
  claimed_at timestamptz,
  claim_expires_at timestamptz,
  attempt_count int not null default 0 check (attempt_count between 0 and 20),
  next_attempt_at timestamptz not null default now(),
  last_status_code int check (last_status_code between 100 and 599),
  sent_at timestamptz,
  skipped_at timestamptz,
  skip_reason text check (skip_reason in ('empty', 'ineligible', 'late', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_agenda_deliveries_account_date_uniq unique (account_id, local_date),
  constraint daily_agenda_deliveries_window_order
    check (window_opens_at < window_closes_at),
  constraint daily_agenda_deliveries_claim_shape
    check (
      (claim_token is null and claimed_at is null and claim_expires_at is null)
      or
      (claim_token is not null and claimed_at is not null and claim_expires_at > claimed_at)
    ),
  constraint daily_agenda_deliveries_skip_shape
    check ((skipped_at is null) = (skip_reason is null)),
  constraint daily_agenda_deliveries_one_outcome
    check (sent_at is null or skipped_at is null)
);

-- The unique key's leading column covers the Account foreign key.
create index daily_agenda_deliveries_pending_idx
  on public.daily_agenda_deliveries (window_closes_at)
  where sent_at is null and skipped_at is null;

create trigger daily_agenda_deliveries_set_updated_at
before update on public.daily_agenda_deliveries
for each row execute function public.set_updated_at();

alter table public.daily_agenda_deliveries enable row level security;

-- As on the Reminder ledger: a policy row keeps the structural default-deny check honest, its
-- literal false makes the ledger invisible to every Account, and the service role, which bypasses
-- RLS, is the only writer.
create policy daily_agenda_deliveries_server_only on public.daily_agenda_deliveries
  for select to authenticated
  using (false);

grant select on public.daily_agenda_deliveries to anon, authenticated, service_role;
grant insert, update, delete on public.daily_agenda_deliveries to service_role;

-- ---------------------------------------------------------------------------
-- Rollout flag
-- ---------------------------------------------------------------------------

-- Gates the Settings control only. The sender does not read it: an Account that has the Daily
-- Agenda on receives it.
insert into public.feature_flags (key, enabled, description)
values (
  'daily-agenda',
  false,
  'Shows the Daily Agenda email setting (#770). Admins see it while this is off.'
)
on conflict (key) do nothing;

-- No schedule yet. As with Reminders, the `pg_cron` job lands in a later release, once
-- `send-daily-agenda` is deployed and its runtime secrets are set, so no release schedules code or
-- credentials that do not exist yet.
