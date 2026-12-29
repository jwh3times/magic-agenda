# Runbook: restore the database from a backup

**Read this before you need it.** The first time you follow these steps should not be during an
outage.

## 0. Choose the route

There are two backups, and they are not interchangeable (#663):

- **Supabase's managed daily backups** (Pro plan, since 2026-11-13): kept **7 days**, point-in-time
  recovery off. Restoring one in place from the dashboard (Database → Backups) replaces this
  project's database: the project is down while it runs, and everything written since that backup
  is lost on every Board. It restores the database only. Storage objects are not rolled back, so a
  file deleted since the backup stays gone, and a file uploaded since stays in the bucket with no
  row pointing at it. **First route when the database broke within the last 7 days and the project
  itself is fine** (section 2's second case).
- **The encrypted nightly bundle** this runbook restores: kept **90 days**, off-platform, and the
  only copy of the attached files. **The route for anything older than 7 days, for a project that
  is gone, for repairing a few damaged rows (section 2's first case), and for the files.** Its
  files can also be put back after a managed restore: run 3.5 against this project.

## The bundle route

- **Produced by:** [`.github/workflows/backup.yml`](../../.github/workflows/backup.yml) — nightly at
  09:00 UTC, plus manual runs (Actions → Backup → Run workflow).
- **Where backups live:** GitHub Actions artifacts on the `Backup` workflow runs, named
  `supabase-backup-YYYY-MM-DD`, **retained 90 days**. Older than that, they are gone.
- **What you need:** the `BACKUP_GPG_PASSPHRASE` value (password manager — it is write-only in
  GitHub, so it cannot be read back out of the repository settings), the Supabase database password,
  and `gpg` plus a `psql` client. Neither tool is as available as it looks:
  - On Windows `gpg` ships with Git for Windows at `C:\Program Files\Git\usr\bin\gpg.exe`. It is on
    Git Bash's `PATH` but **not** PowerShell's, where `gpg` reads as an unknown command. Call it by
    full path (`& "C:\Program Files\Git\usr\bin\gpg.exe" …`) or run that step from Git Bash.
  - `psql` does **not** need to be installed. Every `psql` command below also runs as
    `docker run --rm -v "<dump-dir>:/dump" postgres:17 psql …`, which is how this runbook was last
    rehearsed. Match the image's major version to the server's, or go newer.

## What is in the bundle

| File           | Contents                                                                                                                   | Why it matters                                                                                                                                                                          |
| -------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schema.sql`   | DDL for the `public` schema **only**                                                                                       | Nearly a substitute for `supabase/migrations/` — but it omits `on_auth_user_created`, `on_auth_user_deleted`, and `on_auth_user_first_confirmed`, all triggers on `auth.users`. See 3.1 |
| `data.sql`     | Board data in `public` (including Labels) plus durable `auth` data (`auth.users`, `auth.identities`, enrolled MFA factors) | Restores accounts and their Boards; sessions and temporary auth state are excluded                                                                                                      |
| `storage.sql`  | The `attachments` bucket's configuration and the two `storage.objects` policies                                            | Rebuilds the object-side authorization boundary. **Not the files.** Load it after the data — see 3.4                                                                                    |
| `attachments/` | Every attached file at `objects/<storage_path>`, plus `manifest.json` (size and SHA-256 per file). Since v1.15.23 (#411)   | Puts the files back behind the restored rows. Upload it last, after `storage.sql` — see 3.5                                                                                             |

Bundles made before v1.17.37 also hold `storage.buckets` and `storage.objects` rows in `data.sql`,
which a restore built from the migrations must make room for: see 3.2.

`data.sql` holds the `auth` rows as well as the `public` ones — `supabase db dump --data-only`
includes Supabase-managed schemas even though the schema dump excludes them. There is one data file
and you load it once.

Starting with v1.8.46, the dump excludes `auth.sessions`, `auth.refresh_tokens`,
`auth.mfa_amr_claims`, `auth.mfa_challenges`, `auth.one_time_tokens`, and `auth.flow_state`. The
workflow verifies their absence and the presence of accounts and OAuth links before upload.
Restoring into a fresh project requires users to sign in again and restart any in-progress auth
flows; enrolled MFA factors remain available. Older bundles retain the sessions and temporary auth
state originally captured — the exclusions do not modify existing artifacts.

> **Bundles from v1.2.25–v1.2.26 also contain `auth.sql`.** It is a strict subset of `data.sql`.
> **Ignore it** — loading both inserts `auth.users` twice and fails on a duplicate key.

### Why the data load runs with triggers disabled

**`data.sql` already does this itself.** Its first line is `SET session_replication_role = replica;`
and its last is `RESET ALL;` — the Supabase CLI emits both. You cannot forget the setting, and the
`-c "SET session_replication_role = replica;"` in step 3.2 is therefore **redundant**. It is kept
only because it makes the requirement visible at the call site and costs nothing. What matters is
that you never _strip_ line 1.

**What it is actually for: the `on_auth_user_created` trigger.** Inserting into `auth.users` fires
`handle_new_user()`, which creates a **default** `public.user_settings` row for that
user. `data.sql` inserts `auth.users` well before `public.user_settings`, so the dump then tries to
insert the user's _real_ settings row with the same primary key and fails on a duplicate. The
trigger's own `on conflict do nothing` does not help — it guards the trigger's insert, not the
restore's. Reproduced in the 2026-07-27 rehearsal: trigger present, replica mode off, and the load
dies with `duplicate key value violates unique constraint "user_settings_pkey"`. This only bites
when the target _has_ the trigger, which is a live question — see step 3.1.

**Take the function from the newer migration, not from `init.sql`.** The trigger's DDL has not
moved, but the function it calls has been replaced: the current body is
`supabase/migrations/20260819100000_retire_compatibility_layer.sql:43`, while the `init.sql`
version seeds `user_settings` alone. Copying the older one back would restore a trigger that
silently stops creating everything below.

Since v1.2.76 the same trigger seeds two more rows the same way (`account_profiles`, guarded by its
own `on conflict do nothing`) plus two it cannot guard at all (`boards`, `board_memberships`,
guarded only by "does a current membership already exist", which is false the instant `auth.users`
lands and `board_memberships` hasn't been restored yet). Reasoned from the migrations, not
independently reproduced: `account_profiles` fails the same way `user_settings` does — a duplicate
`account_id` primary key once `data.sql` reaches its own insert. `boards` and `board_memberships` do
**not** fail — the trigger mints a fresh random board id, so there is nothing for the dump's own
board row to collide with — which is worse, not better: it leaves the account owning a second,
empty, phantom board with its own current membership, and no constraint in the schema catches it,
because the unique index is scoped to `(board_id, account_id)`, not to "one current board per
account". This is exactly the failure mode `session_replication_role = replica` on line 1 exists to
prevent; it is one more reason never to strip that line, not a new step to take.

Since the compatibility retirement the phantom Board arrives furnished: the same branch seeds **five
`labels` rows** on it. Same mechanism and same mitigation — they hang off the phantom `boards` row
and sit behind the same membership test, so replica mode stops all five together with it — but
worth naming, because they are what the Label orphan check in step 4 would surface if it ever did
not.

**The circular foreign key on `tasks` is not a hazard here, despite the warning.** `pg_dump` warns
on every run:

```
pg_dump: warning: there are circular foreign-key constraints on this table:
pg_dump: detail: tasks
pg_dump: hint: You might not be able to restore the dump without using --disable-triggers …
```

That is `recur_parent_id` referencing `tasks(id)` — a recurring series is a hidden template row plus
instance rows pointing back at it (`init.sql:42`). The warning is generic advice aimed at
`COPY`-style dumps, and it does not apply to this bundle: the CLI emits **one multi-row `INSERT` per
table**, and foreign keys are `AFTER … FOR EACH ROW` triggers queued to _end of statement_, so every
row is present before any check runs. Row order inside the statement is irrelevant. Verified in the
2026-07-27 rehearsal by forcing the worst case — a template on the statement's final line, 5,064
rows, replica mode off — which restored cleanly.

Do not "fix" the warning by changing what gets dumped. But do not lean on this either if the dump
format ever changes: a switch to `COPY`, or a `--rows-per-insert` cap that splits a table across
statements, would reintroduce exactly the ordering problem the warning describes.

**The `auth.users → boards → board_memberships → tasks` dependency chain is not an ordering hazard
either, for the same reason.** `session_replication_role = replica` disables every FK trigger for
the duration of the load, so it does not matter whether `data.sql` happens to emit `boards` before
`board_memberships` before `tasks` — untested here, since the CLI is not asked to justify its
statement order and nothing in this repo pins it. What replica mode does _not_ disable is `CHECK`
constraints (evaluated directly by the executor, not as a trigger) and unique indexes such as
`board_memberships_current_uniq` — but those need no ordering help either: they were satisfied by
the live database this dump came from, and a dump reproduces rows, not the sequence of writes that
produced them. The one thing that _would_ defeat this is restoring a **partial** `data.sql` (for
example, hand-extracting `public.tasks` rows without their boards) — do not do that; see Step 2 for
when a targeted restore instead of a full one is the right call.

## 1. Get the bundle and open it

```bash
# List recent backup runs, then download the artifact from the one you want.
gh run list --workflow Backup --limit 10
gh run download <run-id> -n supabase-backup-YYYY-MM-DD

gpg --decrypt --output backup.tar.gz supabase-backup-YYYY-MM-DD.tar.gz.gpg
tar -xzf backup.tar.gz          # -> schema.sql, data.sql, storage.sql, attachments/ (v1.2.25-26 bundles add auth.sql; ignore it; bundles before v1.14.15 have no storage.sql, before v1.15.23 no attachments/)
```

If `gpg` reports a bad passphrase, stop — you have the wrong one, and nothing else in this runbook
will work. There is no recovery path for a lost passphrase.

**Do not leave the decrypted archive or its extracted files behind.** They contain production
account data, password hashes, enrolled MFA secrets, and Task content; older bundles also contain
sessions and refresh tokens. Leaving them on disk — especially in a synced folder — defeats the
encryption applied by the backup workflow. Keep them only while following this
procedure, then complete [Step 6](#6-delete-the-plaintext) before leaving the working directory.

## 2. Decide what you are actually restoring

Be honest about the failure before touching production. The three cases are different:

- **Some rows were deleted or corrupted, the project is otherwise healthy.** Do _not_ wholesale
  restore. Load the relevant dump into a **scratch project or a local `supabase start`**, extract
  just the affected rows, and apply them to production as targeted SQL. A full restore would revert
  every legitimate change made since the backup.
- **The database is unusable but the project exists.** If it broke within the last 7 days,
  Supabase's managed restore (section 0) is the quicker route, at the cost of everything written
  since. Otherwise, restore the bundle into a fresh project (below), then repoint the app. Loading
  a bundle over a live database by hand is a second outage on top of the first.
- **The project is gone.** Create a new project, then restore into it.

## 3. Restore into a fresh project

### 3.0 Connect through the Session pooler, not the direct host

The dashboard's **direct** connection string (`db.<ref>.supabase.co`) resolves to an **IPv6-only**
address — Supabase publishes no `A` record for it. On a network without working IPv6 (most home ISPs,
and the maintainer's machine as of 2026-07-27) it fails at the very first command:

```
psql: error: could not translate host name "db.<ref>.supabase.co" to address: Name or service not known
```

Use the **Session pooler** string, which is IPv4-reachable. Note that the username carries the
project ref:

```bash
export PGURI='postgresql://postgres.<ref>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=verify-full'
export PGSSLROOTCERT='/path/to/prod-ca-2021.crt'
```

Copy the exact host from the dashboard (Project Settings → Database → Connection string → Session
pooler). The region and the `aws-0`/`aws-1` prefix vary per project, and a wrong one fails with
`FATAL: (ENOTFOUND) tenant/user postgres.<ref> not found`.

Download the CA certificate from Database Settings → SSL Configuration. Supply the database
password through 1Password to the consuming process (for example, inject `PGPASSWORD`); keep it out
of the URI and shell history. With Docker, mount the certificate and pass `PGSSLROOTCERT` using its
container path, along with the injected `PGPASSWORD`.

Production requires TLS through `[db.ssl_enforcement]` in `supabase/config.toml`, applied by
`supabase config push`. Changing that setting briefly restarts the database. Before loading any
data, verify the Session pooler connection:

```bash
psql "$PGURI" -X -v ON_ERROR_STOP=1 -c '\conninfo' -c 'select 1 as connected;'
```

Expect an SSL connection and `connected = 1`. `verify-full` also checks the CA and hostname;
resolve certificate errors before continuing. See [Supabase SSL enforcement](https://supabase.com/docs/guides/platform/ssl-enforcement).

**It must be the Session pooler on 5432, not the Transaction pooler on 6543.**
`session_replication_role` is a session-level setting and the load runs as a single transaction; the
transaction pooler multiplexes statements across backends and breaks both.

### 3.1 Schema — and the three triggers the bundle cannot carry

**Preferred: apply the migrations.** `supabase link <new-project-ref>` then
`supabase db push --remote` builds the schema from
`supabase/migrations/`, which includes `on_auth_user_created`, `on_auth_user_deleted`, and `on_auth_user_first_confirmed`, so
the result is correct by construction. It is also the right choice whenever the backup predates the
newest migration. Keep `--remote`: since Supabase CLI v3 a bare `db push` targets the local stack,
and the push asks for confirmation before it writes to the hosted project (#640).

**Alternative: load `schema.sql`.** Self-contained, but it is a **`public`-schema dump**, and all
three triggers live on `auth.users` — so **none is in the bundle at all**:

```bash
psql "$PGURI" -v ON_ERROR_STOP=1 -f schema.sql
```

On this path you **must** recreate all three, or the restore looks perfect and three different things
break quietly. `schema.sql` does carry the functions behind them (`handle_new_user()`,
`handle_account_deletion()`, `create_board()` — all `public`-schema objects, so only the
`auth.users` triggers are missing), so it is just the three `create trigger` statements:

```bash
psql "$PGURI" -v ON_ERROR_STOP=1 -c '
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace trigger on_auth_user_deleted
  before delete on auth.users
  for each row execute function public.handle_account_deletion();

drop trigger if exists on_auth_user_first_confirmed on auth.users;
create trigger on_auth_user_first_confirmed
  before update on auth.users
  for each row
  when (
    old.email_confirmed_at is null
    and new.email_confirmed_at is not null
    and old.confirmation_sent_at is not null
  )
  execute function public.discard_unverified_password();'
```

Without `on_auth_user_first_confirmed`, the pre-confirmation password takeover that
`discard_unverified_password()` closes is open again: someone who registered an address they do not
own could keep the password they set before the real owner confirmed it. Nothing fails visibly, which
is exactly why this one matters most. Copy the `when` clause from
`supabase/migrations/20261008160000_password_chosen_after_confirmation.sql` if it has since changed.

Without `on_auth_user_created`, everyone who signs up afterwards gets no `user_settings` row (and,
since v1.2.76, no `account_profiles`/`boards`/`board_memberships` rows either — a broken account with
nowhere to put a task). Without `on_auth_user_deleted`, the very next `delete-account` call fails
outright: `board_memberships.account_id` is `on delete set null` but the table's check constraint
requires a null `account_id` to sit on an already-ended row, so the delete raises
`Database error deleting user` instead of quietly degrading. That failure mode is loud, not silent —
but it is still worth getting right the first time rather than discovering it mid-incident.

`supabase/migrations/20260629120000_init.sql:109` is the source of truth for the first trigger's DDL;
`supabase/migrations/20260813210400_account_deletion.sql` is the source of truth for the second.
Copy from there if either has since changed. Note the split for the first one: the `create trigger`
statement is still the `init.sql` line above, but its **function** has since been replaced and now
lives in `20260819100000_retire_compatibility_layer.sql:43`. On this path `schema.sql` supplies the
function, so only the trigger statements are yours to write — but if you ever recreate the function
by hand, take it from the newer migration. Step 4 asserts all three triggers exist, because nothing else
surfaces this: the 2026-07-27 rehearsal found the first one missing only by inserting a probe user
and checking whether settings appeared. Order does not matter — `data.sql` runs in replica mode, so
both triggers are inert during the load whether they exist yet or not.

### 3.2 Data

```bash
# All rows — accounts and boards together. data.sql sets replica mode on line 1 and RESETs at the
# end, so the -c below is redundant but harmless. Never strip line 1.
psql "$PGURI" -v ON_ERROR_STOP=1 --single-transaction \
  -c "SET session_replication_role = replica;" \
  -f data.sql
```

`-v ON_ERROR_STOP=1` is not optional: without it `psql` continues past failures and you end up with
a partial restore that looks like it worked. `--single-transaction` means a mid-file failure rolls
back cleanly instead of leaving half the board loaded.

**Bundles made before v1.17.37 also carry `storage.buckets` and `storage.objects` rows** (#463).
`--data-only` takes the platform's `storage` schema as well as `auth`, which the workflow did not
exclude until then. On the preferred path in 3.1 the migrations have already created the
`attachments` bucket, so the load stops at `storage.buckets` with
`duplicate key value violates unique constraint "buckets_pkey"` and rolls back. Before loading such
a bundle, delete that bucket through the Storage API. It is empty on a fresh target, and 3.4 puts
its configuration back. Use the restored project's URL and its **legacy `service_role` key**
(Project Settings → API): this call sends the key as a bearer token too, which a new-style
`sb_secret_` key is not. As in 3.5, keep the key out of shell history:

```bash
RESTORE_SUPABASE_URL=https://<new-ref>.supabase.co RESTORE_SERVICE_KEY=<service_role key> \
  sh -c 'curl -fsS -X DELETE "$RESTORE_SUPABASE_URL/storage/v1/bucket/attachments" \
    -H "apikey: $RESTORE_SERVICE_KEY" -H "Authorization: Bearer $RESTORE_SERVICE_KEY"'
```

Expect HTTP 200 and a short JSON confirmation. `-f` makes any other answer fail visibly here rather
than at the load. The Storage API refuses to delete a bucket that still holds objects, so on a
target that is not fresh this fails rather than discarding files.

The `storage.objects` rows such a bundle restores point at files the new project does not have yet.
3.5 uploads over them, which works because uploads upsert, but it also changes what step 4 can tell
you: see the attachment check there. On the `schema.sql` path the bucket does not exist yet, and the
load creates it.

For scale: the 2026-07-27 rehearsal restored 5 accounts and 3 tasks in about 4 seconds end to end. A
slow restore means something is wrong, not that it is working hard.

`SET session_replication_role` needs privilege the Supabase `postgres` role does have — **verified
2026-07-27**, where it reports `usesuper = f` and the `SET` still succeeds. If it is ever refused,
remember the setting also sits on **line 1 of `data.sql`**, so the load aborts inside the file and
`--single-transaction` rolls it back. You would then have to both strip that line _and_ drop
`on_auth_user_created` for the duration, then recreate it — and, since v1.2.76, `on_auth_user_deleted`
too, though that one is far less likely to fire mid-load (nothing in `data.sql` deletes from
`auth.users`). Dropping the trigger(s) alone is sufficient — the foreign-key ordering is a non-issue,
as above — which the rehearsal confirmed for `on_auth_user_created`.

### 3.4 Attachments storage — the boundary, not the files

**Load this after the data, and before the files in 3.5.**

```bash
psql "$PGURI" -v ON_ERROR_STOP=1 -f storage.sql
```

`storage.buckets` and `storage.objects` are provisioned by the Supabase platform, so this file
assumes those tables already exist — which they do in any real project. It is idempotent: the
bucket is an `insert ... on conflict do update`, and each policy is preceded by
`drop policy if exists`, so running it twice, or onto a project that already has some of it, is
safe.

This file is the boundary, not the files. It restores the bucket's configuration
(`public = false`, the 10 MiB limit, the MIME allow-list) and its membership-scoped SELECT/DELETE
object policies. Direct INSERT/UPDATE policies must stay absent because uploads cross the quota
command. `data.sql` restores the `task_attachments` rows; until 3.5 puts the files back, each
attachment renders as a placeholder and will not open.

Bundles made before v1.15.4 contain the retired attachment INSERT/UPDATE policies. After applying
one, replay migrations through `20261008120000_attachment_objects_require_row.sql` **after**
`storage.sql`; otherwise the restore reopens direct uploads and bypasses the Board quota command.

**If `storage.sql` is missing from your bundle**, it predates v1.14.15. Recreate the bucket and its
current policies by replaying migrations through
`20261008120000_attachment_objects_require_row.sql` (it redefines `attachments_select_member` and
creates `app_private.attachment_object_matches`); applying only the original attachment foundation
would restore obsolete direct-write policies and bypass the Board quota command. Do not leave the
bucket absent and do not create it from the dashboard without the policies: a bucket with no policy
is default-deny (the feature breaks silently), and a bucket created `public` makes every policy
decorative.

### 3.5 Attachment files

**Bundles from v1.15.23 onward** carry the files in `attachments/`. Run this after `storage.sql`, so
the bucket exists as private before anything is written into it. It needs the restored project's URL
and a **service key** (Project Settings → API; the legacy `service_role` key or a new `sb_secret_`
key). Keep that key out of shell history and delete it from the environment when you are done:

```bash
node scripts/restore-attachments.mjs --verify-only attachments   # re-hash every file first
RESTORE_SUPABASE_URL=https://<new-ref>.supabase.co RESTORE_SERVICE_KEY=<service key> \
  node scripts/restore-attachments.mjs attachments
```

The script re-verifies the bundle, uploads each file at its original path (the path
`task_attachments.storage_path` already names), then downloads each one back and compares its
SHA-256. It prints counts only. Uploads upsert, so a rerun after a partial failure is safe. It uses
the service key and deliberately bypasses the Board quota command, because these files were admitted
once already and their quota rows came back with `data.sql`.

**Bundles made before v1.15.23 have no `attachments/` directory, and their files are gone.** If that
matters for the incident you are handling, say so explicitly when you report the restore — "all data
restored" is false if anyone had attachments. The nightly job also warns when `task_attachments` rows
had no object at dump time; those files are in no bundle either.

## 4. Verify before declaring victory

```sql
select count(*) from auth.users;
select count(*) from auth.identities;
select count(*) from auth.mfa_factors;
select count(*) from public.tasks;
select count(*) from public.user_settings;
select count(*) from public.boards;
select count(*) from public.board_memberships;
select count(*) from public.account_profiles;
select count(*) from public.labels;
-- `tasks.user_id` is gone as of #197 (20260819190000) -- dropped along with `tasks.category` and
-- `tasks.label_assignment_explicit`, so there is no longer a user-orphan check to run here. A
-- bundle taken before that migration still has `user_id` values in its `data.sql` INSERTs; restoring
-- one against a schema built from current `supabase/migrations/` (the preferred path in 3.1) fails
-- outright on `column "user_id" of relation "tasks" does not exist` rather than restoring silently
-- wrong. If that happens, load `schema.sql` from the *same* bundle instead (3.1's alternative path),
-- which still has the column, and skip this section's newer checks that assume the Board tables.

-- Nor a board that did not come back — the v1.2.76 companion to the check above. board_id is NOT
-- NULL (20260814020000), so a task with no board is already refused; a task pointing at a
-- board that is simply absent from the restore is the defect:
select count(*) from public.tasks t
  left join public.boards b on b.id = t.board_id
 where t.board_id is not null and b.id is null;   -- must be 0

-- Nor a task pointing at a Label that did not come back. Added after the 2026-08-19 rehearsal, which
-- deleted every `labels` row from a healthy restore and found that EVERY check in this section still
-- reported clean -- the tasks kept their `label_id` values and nothing here looked at them. Labels
-- shipped after the previous rehearsal, and this section was never extended to cover them:
select count(*) from public.tasks t
  left join public.labels l on l.id = t.label_id
 where t.label_id is not null and l.id is null;   -- must be 0

-- The same shape one level up: a Label, or a Membership, pointing at a Board that is absent. The
-- board_id check above only covers tasks, so a restore missing `boards` alone would leave these two
-- dangling unreported:
select count(*) from public.labels l
  left join public.boards b on b.id = l.board_id
 where b.id is null;                              -- must be 0
select count(*) from public.board_memberships m
  left join public.boards b on b.id = m.board_id
 where b.id is null;                              -- must be 0

-- Nor a board without a current owner — the backfill's own gate (20260813210200), re-checked here
-- because a partial restore of board_memberships would violate it silently, not loudly:
select count(*) from public.boards b
 where not exists (
   select 1 from public.board_memberships m
    where m.board_id = b.id and m.role = 'owner' and m.ended_at is null
 );   -- must be 0

-- And no recurring instance may reference a template that did not come back. This is the check
-- that catches a restore done with FK triggers disabled but rows missing — the failure the
-- disabled triggers would otherwise have hidden:
select count(*) from public.tasks t
  left join public.tasks p on p.id = t.recur_parent_id
 where t.recur_parent_id is not null and p.id is null;   -- must be 0

-- Authorization came back. RLS is the ONLY authorization boundary in this app, so a restore that
-- silently lost it is a security incident that every count above would still report as clean.
-- `labels` matters twice over: it is in the supabase_realtime publication, where losing RLS also
-- escalates DELETE fan-out from primary keys to FULL deleted rows sent to every subscriber.
select c.relname, c.relrowsecurity from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
-- must return no rows: every table in public has RLS enabled
-- Policies came back, per table. This deliberately does NOT assert a single total: that number was
-- hard-coded three times (12, 17, 18) and went stale on the next schema change every time, and CI
-- cannot catch it because backup.yml only asserts a floor. What matters during a restore is not the
-- exact total but that no table came back with NONE, which is the shape a partial restore takes:
select c.relname,
       count(p.polname) as policies
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  left join pg_policy p on p.polrelid = c.oid
 where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
 group by c.relname
 order by 1;
-- Every row must show a non-zero count, and the table list should be every table in public. As of
-- 2026-08-19 the six core tables read: account_profiles 2, board_memberships 2, boards 3, labels 4,
-- tasks 4, user_settings 3 -- but later tables have since joined them, so read the shape, not the sum.

-- The three auth-schema triggers exist. schema.sql cannot carry any of them (see 3.1), and their
-- absence is invisible until, respectively, a new user signs up and silently gets no settings/board
-- row, an existing user tries to delete their account and gets "Database error deleting user", or
-- someone exploits a password set before the address was confirmed (no error at all):
select count(*) from pg_trigger where tgname = 'on_auth_user_created';  -- must be 1
select count(*) from pg_trigger where tgname = 'on_auth_user_deleted';  -- must be 1
select count(*) from pg_trigger where tgname = 'on_auth_user_first_confirmed';  -- must be 1
```

If any count is wrong, do not put the project back in front of users — the restore is incomplete, and
disabled FK triggers mean the database will not tell you again.

**Read the recurrence check honestly.** It returns `0` both when recurrence restored correctly and
when there is no recurrence data at all. As of 2026-07-27 production holds zero templates and zero
instances, so on today's data that query **cannot fail**. Keep it for the day there is recurrence
data, but do not read a green result as evidence those rows came back.

For backups from v1.8.46 onward, also verify these counts are **zero before any test sign-in** in
the fresh restore target. These assertions do not apply to older bundles, which included session
state.

```sql
select count(*) from auth.sessions;
select count(*) from auth.refresh_tokens;
select count(*) from auth.mfa_amr_claims;
select count(*) from auth.mfa_challenges;
select count(*) from auth.one_time_tokens;
select count(*) from auth.flow_state;
```

For backups from v1.15.23 onward, every attachment row should have its file back after 3.5. Expect
zero here, apart from any rows the nightly job warned had no object at dump time. **For a bundle
made before v1.17.37 this query cannot fail:** its `data.sql` restored the `storage.objects` rows
themselves, so it returns zero before a single file is uploaded. The 2026-10-15 rehearsal measured
exactly that, while downloading the attachment returned an error. For those bundles the evidence is
3.5's `Restored and read back N attachment objects` line, with N equal to the manifest's count.

```sql
select count(*) from public.task_attachments a
 where not exists (
   select 1 from storage.objects o
    where o.bucket_id = 'attachments' and o.name = a.storage_path
 );
```

Then sign in as a real user and confirm a board renders, a task saves, and realtime still syncs.
Check OAuth sign-in and enrolled MFA as applicable.

## 5. If it is a new project, repoint the app

The project ref changes, so:

1. Update `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in both the Cloudflare Pages project
   (Production **and** Preview) and the Cloudflare Worker's build variables in Workers Builds
   (production **and** previews) — these values are inlined at build time, so a new build and
   deploy is required on each host.
2. Update the `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD`, and `SUPABASE_ACCESS_TOKEN` repository
   secrets.
3. Re-apply auth configuration: merge any change touching `supabase/config.toml` (or run the
   **Deploy Auth Config** workflow manually) so the redirect allow-list, password policy, SMTP, the
   connection pooler's mode and sizes, and the email templates land on the new project. A restored
   database does **not** carry these. Neither does that deploy carry the production settings
   `config.toml` leaves undeclared, leaked-password protection among them: set each one on the new
   project by hand, as [When changing Supabase config](../agents/supabase-config.md) lists them.
4. Recreate the Google OAuth client's redirect URI for the new `<ref>.supabase.co` host.

## 6. Delete the plaintext

After the restore and verification are complete, record any hash you need and delete both the
decrypted archive, every extracted SQL file, and the extracted attachment files — those are users'
own photographs and documents. Keep only the encrypted `.gpg` bundle:

```bash
rm -rf backup.tar.gz schema.sql data.sql storage.sql auth.sql attachments
```

If you extracted into a dedicated scratch directory, delete that directory instead. Confirm that no
plaintext copy remains before closing the session.

## Rehearse it

Restores that have never been run do not work. Once a quarter, or after any change to the backup
workflow: create a throwaway Supabase project, run steps 1–4 against it, confirm the counts, and
delete it. It costs twenty minutes and it is the only thing that turns this file from a hope into a
procedure.

Rehearse in **two passes** — they catch different classes of defect, and the cheap one catches most:

1. **Local `supabase start`**, with `drop schema public cascade; create schema public;` first to
   simulate a fresh project. Free, fast to retry, and it exercises the whole load. But you are
   superuser locally, so it can never test the privilege question in 3.2, and it tells you nothing
   about connectivity.
2. **A throwaway hosted project**, which is the only place 3.0 (IPv6 vs. the pooler) and 3.2
   (`session_replication_role` as a non-superuser) are real. Delete it immediately afterwards — it
   holds every user's email address and password hash.

**Only partly rehearsed against the Board tables.** The 2026-07-27 rehearsal below predates
`account_profiles` / `boards` / `board_memberships`, the `on_auth_user_deleted` trigger, and the
`board_id` orphan/ownership checks added to Step 4 in v1.2.76. A **dump-side** pass on 2026-08-14
verified what the bundle contains (see the log), which upgraded one claim in this file from reasoned
to measured: `schema.sql` really does carry **zero** `auth.users` triggers, so the recreate commands
in 3.1 are load-bearing rather than precautionary.

The **load** side of a Board-era bundle was first run on 2026-10-15 (#463): a production bundle,
restored locally through 3.1's preferred path, then 3.2–3.5 and every step 4 check. What is still
unverified is the hosted half of that pass: the Session pooler and `session_replication_role` as a
non-superuser have not been exercised against a Board-era bundle. The local pass did exercise
replica-mode FK suppression and the CLI's `INSERT`-per-table shape on real Board data, and every
step 4 count. A dump-side pass alone cannot, because the `public`-only `schema.sql` carries six
foreign keys into `auth.users` and therefore cannot be restored into a bare database at all. It
needs a project that provisions `auth` itself, which is exactly why step 1 says to create one.

### Rehearsal log

- **2026-10-15** — **first full restore of a production bundle since the Board tables, local, with
  the attachment files** (#463). Bundle `supabase-backup-2026-10-15` from Backup run `38746969431`.
  Decrypted on the maintainer's machine with the passphrase held in the password manager, which
  confirms it still matches the workflow's secret. Run from an agent session's shell, the first try
  printed `cancelled by user` before any prompt, and the second `Bad session key`, also without a
  prompt. After `gpgconf --reload gpg-agent` the same command succeeded. If `gpg` fails without
  having asked for the passphrase, reload the agent before doubting the passphrase.
  Restored into a local stack built from `supabase/migrations/` (3.1's preferred path), then 3.2,
  3.4 and 3.5, then every step 4 check.

  **Found one defect, in the backup workflow rather than the runbook.** `data.sql` carried
  `storage.buckets` and `storage.objects` rows, contrary to `docs/agents/backups.md`, which said the
  dumps had deliberately not been widened to `storage`. `--data-only` takes the platform's `storage`
  schema anyway, as it takes `auth`. That broke the restore twice over:
  - the migrations had already created the `attachments` bucket, so 3.2 died on `buckets_pkey` and
    rolled back;
  - the restored `storage.objects` rows made step 4's "every attachment has its object" query
    return 0 before any file was uploaded, while downloading the attachment returned HTTP 500.

  Fixed in the same change: the workflow excludes both tables, and its verify step refuses any
  `storage` table in `data.sql`, checked against this bundle and against real local dumps with and
  without the flags. Bundles made before v1.17.37 still carry the rows, so 3.2 now says to delete
  the empty bucket through the Storage API first, and step 4 says the attachment query cannot fail
  for them. That is the workaround this pass used.

  Measured after the workaround:
  - **3.2:** the load ran in replica mode with exit 0. That is 7 accounts, 7 identities, 1 MFA
    factor, 64 Tasks, 7 Boards, 8 Memberships, 7 profiles, 7 settings rows, 35 Labels and 1
    attachment row.
  - **3.4:** `storage.sql` loaded and left the bucket private at 10 MiB, with both object policies.
  - **Before 3.2:** the bucket the migrations created was deleted through the Storage API with the
    legacy `service_role` key, sent as both `apikey` and bearer token. That is the workaround now
    in 3.2.
  - **3.5:** `--verify-only` passed 1 object (210 bytes) against the manifest. The restore wrote and
    read it back with a new-style `sb_secret_` key sent in `apikey` only, and a rerun with the
    legacy `service_role` key upserted cleanly. Storage accepted `x-upsert: true` and the
    `Content-Type` exactly as the script sends them: the object's recorded MIME type matches the
    row's.
  - **Step 4:** every check passed. All six orphan and ownership checks read 0; all 15 `public`
    tables have RLS and at least one policy; all three `auth.users` triggers exist; all six
    excluded auth tables are empty.
  - **The recurrence check:** it still proves nothing on this data, because production holds no
    recurring Occurrences.
  - **In the app:** a new account, added to the attachment's Board as a viewer, opened the Task
    against the restored stack. The thumbnail decoded and the signed URL returned 200, with bytes
    matching the manifest's SHA-256. Opening it as a member exercises the restored
    `attachments_select_member` policy rather than the service key.

  Not exercised: the hosted half (3.0's Session pooler, 3.2's privilege question), OAuth sign-in
  and MFA on the restored accounts, and realtime. Plaintext deleted per section 6 afterwards.

- **2026-09-09** — citation correction only, no procedure exercised (#306, from the 2026-09-04
  security review).
  Two references to `handle_new_user()` pointed at `init.sql`, whose version of the function seeds
  `user_settings` alone; the current body has lived in
  `20260819100000_retire_compatibility_layer.sql` since the compatibility retirement, and a
  restorer copying from the cited line would have recreated the wrong function. The trigger
  paragraph also gained the Board's five seeded Labels, which the same trigger has been creating
  unmentioned. No step changed.

- **2026-09-09** — connection-only verification after enabling production SSL enforcement (#301).
  The Management API reported enforcement applied successfully. The Session pooler accepted
  `postgres:17 psql` with `sslmode=verify-full`, reported an SSL connection, and returned
  `connected = 1`. A separate verified TLS session accepted `BEGIN`,
  `SET LOCAL session_replication_role = replica`, and `ROLLBACK`; no data was written. A plaintext
  connection using a dummy password was rejected with an SSL-required error. This did not exercise
  artifact download, decryption, or a data restore.

- **2026-09-06 — auth-data exclusion check (#289), synthetic local data only.** Executed the
  pinned Supabase CLI's generated data-dump script against a disposable Postgres database with
  rows in all six excluded tables plus accounts, OAuth links, MFA factors, and Board tables. The
  workflow verifier accepted the filtered dump and rejected each excluded table when reintroduced.
  Restoring into a fresh fixture database preserved retained rows and left all six excluded tables
  empty. This verifies dump filtering and the upload guard, not a full Supabase auth rehearsal or
  production restore.

- **2026-08-19** — **dump-and-restore, local, against the current schema** (#202). The first
  rehearsal since Boards, Labels, the Board lifecycle, realtime Labels, and the compatibility
  retirement all shipped: the last full pass predates every one of them. Seeded three accounts with
  four Boards, twenty Labels, and twelve Tasks **including three real recurring series** — chosen
  deliberately, because this file records that its own recurrence check "cannot fail" on production's
  data, so a rehearsal without recurrence leaves it exactly as untested as before. Dumped with the
  workflow's own two `supabase db dump` commands, restored via 3.1's preferred path (schema from
  migrations) and 3.2 verbatim, through the documented `docker run … postgres:17 psql` route because
  `psql` is not on this machine's `PATH` — as this file predicts. Restore clean, exit 0. Every step 4
  check passed, which confirms the three corrections made in v1.8.0/v1.8.2/v1.8.4 hold up under an
  actual run rather than only under review.

  **Found one defect, and it is the reason a passing rehearsal is not the same as a useless one.**
  Step 4 had **no Label checks at all** — Labels shipped after the previous rehearsal and this
  section was never extended. Demonstrated rather than reasoned: deleting every `labels` row from an
  otherwise healthy restore left three Tasks holding dangling `label_id` values, and **every single
  check in step 4 still reported clean**, byte-identical to the healthy run. That is precisely the
  failure this section exists to catch, and precisely what "disabled FK triggers mean the database
  will not tell you again" describes. Added a `labels` count, a Task→Label orphan check, and the two
  containment checks one level up (Label→Board, Membership→Board), then re-ran against the corrupted
  database to confirm they fire before restoring it and confirming no false positives.

  Also replaced the exact policy total with a **per-table breakdown**. That number had been
  hard-coded three times (12, 17, 18) and went stale on the very next schema change each time, with
  no CI able to catch it because `backup.yml` asserts only a floor. What a restore actually needs to
  know is that no table came back with zero policies, which is the shape a partial restore takes.

  Not exercised, and still unverified outside CI since 2026-07-27: GPG decryption of a real bundle
  and the artifact download path. `BACKUP_GPG_PASSPHRASE` is write-only in GitHub and was not
  available to this pass.

- **2026-08-14** — **dump-side only**, at the authorization cutover. Dumped a real local database
  with the same `supabase db dump` the workflow runs, then ran the workflow's own assertions against
  the output. Confirmed the bundle carries all 12 policies, all four `public` functions including
  the three lifecycle ones, the `board_id` NOT NULL, and the composite recurrence foreign key; and
  that it carries **zero** `auth.users` triggers and six foreign keys into `auth.users`.
  **Found one defect, which is the reason this pass was worth running:** the function assertion
  added to `backup.yml` in v1.2.76 was written as `grep "FUNCTION public\.$fn"` and verified against
  raw `pg_dump`, which writes identifiers unquoted. The workflow runs `supabase db dump`, which
  writes `"public"."handle_new_user"` — so the assertion could never match and would have failed the
  entire backup job on its next nightly run, producing no backup. The last successful run was
  2026-08-13 10:02Z, before that change merged, so nothing was lost. Fixed by normalising quotes the
  way the existing table check already did, two lines above it. No restore was performed: the
  `public`-only dump cannot load into a bare database.
- **2026-07-27** — first full rehearsal, against backup run `30265510548`. Restored twice, locally
  and into a throwaway hosted project via the Session pooler. Both reached counts matching production
  (5 accounts, 3 tasks, 5 settings rows) with both orphan checks at 0, RLS on, and 7 policies present;
  the whole restore took ~4 seconds. The passphrase held in the password manager decrypted the bundle,
  which had never been confirmed outside CI. Six defects in this runbook were found and fixed in the
  same change: the IPv6-only direct host, the missing `on_auth_user_created` trigger, the absent
  RLS/policy/trigger verification, the mis-stated circular-FK hazard, the unexplained redundant `SET`,
  and the incomplete privilege fallback. Every one of them was found by running the file, not reading
  it.
