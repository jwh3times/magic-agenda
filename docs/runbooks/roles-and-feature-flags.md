# Roles and feature flags

Account administration controls feature rollout. It grants no access to another Account's Boards
or Tasks. Board Membership remains the authorization boundary for Board content.

## Assign or revoke an administrator

Use a trusted SQL connection as the migration owner. Resolve and verify the intended Account's
UUID before running either statement. **Before granting the role, confirm the Account already has a
verified two-factor factor** (`select status from auth.mfa_factors where user_id = '<uuid>'`
returns `verified`). The admin dashboard only accepts a factor that predates the session, which
stops a stolen session from enrolling its own, but an admin with no factor at all is protected by
their password alone. There is no signup option, profile edit, or client API that
can assign a role; even an administrator cannot assign another administrator through the Data API.

```sql
insert into public.user_roles (user_id, role)
values ('<verified-account-uuid>'::uuid, 'admin');

-- Revoke: the next flag write is checked against the live database row.
delete from public.user_roles where user_id = '<verified-account-uuid>'::uuid;
```

Do not add the role to JWT claims. Deleting an Account cascades to its role. No administrator is
seeded by migrations, and there is no screen for assigning roles.

## Use the admin dashboard

An administrator sees an **Admin** link in Settings, which opens `/admin`: aggregate statistics,
the account list (email, dates, two-factor status, role, and owned Board and Task counts), and flag
toggles. It never shows Task content. The statistics and account list require a two-factor
session whose factor was enrolled before that sign-in: turn on two-factor authentication in
Settings, then sign out and sign in again. Without one, the page explains the refusal instead of
showing data.

## Define a rollout flag

An authenticated administrator may insert and delete flag definitions, or update their `enabled`
and `description` fields. The admin dashboard edits the latter two; creation and deletion stay in
SQL. Keys are immutable through the Data API. Trusted SQL can also manage
definitions:

```sql
insert into public.feature_flags (key, enabled, description)
values ('example_feature', false, 'Describe the gated behavior');

update public.feature_flags set enabled = true where key = 'example_feature';
```

Every authenticated Account can read every flag and description, so keep confidential information
out of both. Missing flags are disabled; deleting a flag disables its gate on the next refresh.

### Staged rollouts: administrators first, then everyone

Flags are global, so "admins first, then everyone" is split across code and the flag:
`useRollout(flag)` (`src/access/useRollout.ts`) shows a feature to **administrators always**, and
to everyone once its flag is enabled. Stage 1 needs no flag change; stage 2 is enabling the flag.
`board-sharing` and `daily-agenda` are the flags it accepts (its `RolloutFlag` type).

### Shared Boards: a two-stage rollout (#443)

`useBoardSharing()` is `useRollout('board-sharing')`: it shows the sharing UI (Members,
invitations, Assignee, "Assigned to me") to administrators always, and to everyone once
`board-sharing` is enabled.

1. **Stage 1 — administrators.** Nothing to do: it begins when #443 deploys. Verify with a second,
   non-admin account: invite it from Settings → Boards → Members, open the link signed out, sign in
   as that account, and join. The shared Board appears in its switcher. It sees no membership
   controls yet, which is expected.
2. **Stage 2 — everyone.** When stage 1 has been verified, create the flag already enabled:

   ```sql
   insert into public.feature_flags (key, enabled, description)
   values ('board-sharing', true, 'Shared Boards: invitations, members, and Assignees');
   ```

   To withdraw it, `update public.feature_flags set enabled = false where key = 'board-sharing';`.
   That hides the controls again, but existing shared Boards, Memberships, and invitations keep
   working, because the flag gates UI only.

### Daily Agenda: a two-stage rollout (#770)

`useRollout('daily-agenda')` shows the Daily Agenda control in Settings → Notifications. The flag
row is seeded disabled by `20261209120000_daily_agenda_foundation.sql`, and the sender ignores it:
it gates the control only, so an Account whose hour is already set keeps receiving the email
whatever the flag says. The sender also needs its runtime secrets before anything is sent; see
[the Daily Agenda](../agents/pwa-offline.md#the-daily-agenda-770).

1. **Stage 1 — administrators.** As an administrator with a concrete Timezone in Settings → Dates,
   turn on "Email me a Daily Agenda" and pick the coming hour. Confirm the email arrives once, then
   follow its unsubscribe link signed out and confirm Settings shows it off.
2. **Stage 2 — everyone.** When stage 1 has been verified:

   ```sql
   update public.feature_flags set enabled = true where key = 'daily-agenda';
   ```

   Setting it back to `false` hides the control again; it turns no one's Daily Agenda off.

## Consume flags in React

Under `AuthProvider`, use the hooks directly; no additional provider is required:

```tsx
const { isEnabled, loading, error, reload } = useFlags()
const { isAdmin } = useRole()
```

Import them from `src/access/useFlags` and `src/access/useRole`. Gate a feature with
`isEnabled('example_feature')`, or with `useRollout` (above) for a staged rollout; use `isAdmin`
only to show administrator controls. A UI gate is never authorization: enforce every protected
read or write independently in database policies.

The hooks read on mount, session change, reconnection, window focus, and every minute. `reload()`
allows an immediate refresh after a flag edit. Requests are ordered so late responses cannot
overwrite a newer result. Account changes clear old values immediately. Offline mode, sign-out,
and read errors close gates; no role or flag data is persisted locally. Each mounted hook owns its
read lifecycle, so put it at the feature boundary rather than inside every item in a list.

## Verify a change

Use two distinct authenticated clients and an anonymous client. The administrator must be able to
manage flags; the ordinary Account must read them but cannot write them or assign itself a role;
the anonymous client must read no rows. Revoke the administrator using SQL and retry a write with
the same signed-in client: it must fail without signing out. `tests/rls/feature_flags.test.ts`
exercises these boundaries against the local stack, including helper isolation from the Data API.

The tables are included in ordinary public-schema backups. A restore should preserve role rows
and flag definitions, while the migration recreates their grants, policies, and private helper.
