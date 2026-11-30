# Boards, membership, and account administration

Containment is the authorization boundary: every Task, Label, and Membership is scoped by Board.
Read before changing an RLS policy, a Data API grant, a Board lifecycle function, or anything that
writes `board_id`.

## Board ownership: containment IS the authorization boundary

`account_profiles`, `boards`, and `board_memberships` exist in production, every Account starts with
one Board (and can create or join more), and every task carries a `board_id` — which is now **NOT NULL and authoritative**. The
four `tasks` policies compare `board_id` against the caller's current Memberships; `user_id` was no
longer an authorization input anywhere even before it was dropped from the table entirely (#197).

**`board_id = NULL` meaning "the personal board" was considered and rejected**, and the reason is
worth keeping because it generalizes past Boards. The zero-migration appeal is real: nothing has to
be backfilled and the deployed client keeps working. What it buys is two task-ownership models
preserved indefinitely, so every reader, policy, realtime filter, snapshot, and export path has to
handle both forever. The same trap appears one table over whenever a new Board-scoped thing is
tempted to scope by Account instead — Labels were made Board-scoped from their first migration for
exactly this reason, and a user-prefixed storage path for attachments would reintroduce it. Prefer
one containment model and pay the migration.

The policy shape is `board_id in (select ...)` rather than a helper function of `board_id`, and that
is deliberate on two counts. A function taking the row's Board id cannot be hoisted to an InitPlan,
so it would run once per row on the hottest query in the app; the uncorrelated subquery is evaluated
once per statement. And it needs no `security definer` helper, so this policy needs no private schema —
a policy that subqueries a **different** relation does not recurse.

Read/write split: SELECT is any current member (Viewers included — that is what Viewer means),
while INSERT/UPDATE/DELETE require `owner` or `editor`. UPDATE carries both `using` and `with check`
and they answer different questions: `using` picks which rows may be targeted, `with check` decides
what they may become. Without the second, an editable task could be UPDATEd to carry another Board's
id, which is content transfer by field write. `tests/rls/boards.test.ts` pins all of this, including
a Viewer being refused, an ended Membership granting nothing, and a Series being unable to span
Boards — that last one enforced by the composite foreign key
`(board_id, recur_parent_id) -> (board_id, id)`, not by a policy, so it holds even for a caller who
can legitimately edit both Boards.

These are load-bearing and none is obvious from the schema alone:

- **`handle_new_user` now seeds the Account foundation** — settings, profile, Board, Owner
  Membership, and the Board's five ordinary seeded Labels — in the signup transaction. A failure in
  any of them fails registration, which is the correct trade (an Account with no usable Board is
  broken) but puts this function on the critical path of every signup. It
  is hardened per the plan: `security definer` with `set search_path = ''`, so **every reference in
  its body must be schema-qualified** — an unqualified one is now a runtime error, not a silent
  resolution.
- **`handle_account_deletion` is required by the check constraint, not optional polish.**
  `board_memberships.account_id` is `on delete set null` and the table carries
  `check (account_id is not null or ended_at is not null)`, so deleting an `auth.users` row nulls
  `account_id` on a still-current row and the check fires — `Database error deleting user`, for
  every account. This `before delete` trigger ends Memberships and drops Private Boards first. It
  reads `old.id`, never `auth.uid()`, because `auth.admin.deleteUser` runs administratively. If a
  future deletion failure points here, fix the ordering, not the constraint.
- **`tasks_infer_board_id` is gone, and its removal was the security event.** It routed a
  board-less insert to the account's single Board, which was correct only while there _was_ one.
  It was dropped in the same migration that shipped `create_board`, so a pre-cutover client now
  fails closed instead of filing a task into an arbitrary Board. Be precise about which guard
  catches it, because it is not the obvious one: Postgres evaluates a policy's `with check` before
  the NOT NULL constraint, and `tasks_insert_editor` asks whether `board_id in (select …)` — which
  for a NULL board is NULL, not `true`. The refusal is therefore
  `new row violates row-level security policy`, never a null-violation, and a test asserting the
  latter would never pass. `tests/rls/boards.test.ts` pins both halves: the board-less insert is
  refused _and_ writes nothing, and the same client succeeds the moment it names a Board — without
  that second half, a policy that denied everything would pass the first.
- **`create_board` is the only way a Board comes into existence, and it is an RPC for a reason.** A
  Board and its Owner Membership must appear together — a Board with no Membership is unreachable
  by every policy here — and there is no non-escalating way to let a client write the Membership.
  A self-serve INSERT policy on `board_memberships` would let any account claim Ownership of any
  `board_id`; narrowing it to "a Board with no Memberships yet" subqueries its own table and
  recurses. So `board_memberships` still has no INSERT policy at all, and the function takes **no
  account parameter** — any parameter that could name another account would reintroduce exactly the
  escalation the design avoids. It is `security definer` in `public`, hardened like
  `handle_new_user`: empty `search_path`, `revoke all from public`, `grant execute to
authenticated`. It carries an abuse ceiling of 100 current Memberships per account — not a
  product limit, just a bound on the one call that writes three tables at once.
- **`create_board` and `handle_new_user` each carry their own copy of the seeded Label list.** A
  shared helper would have to take the account as a parameter to serve the signup trigger, which is
  the escalation surface above, so the duplication is deliberate. What keeps them from drifting is
  a test, not a comment: `board_creation.test.ts` asserts a created Board and a signup Board have
  identical vocabularies.
- **`app_private` holds policy helpers.** Account-level administration introduced
  `app_private.is_admin()` for feature-flag writes. Board policies remain Membership-scoped;
  administration grants no additional access to Board content. A _co-member_ clause on
  `board_memberships` would need a helper because it subqueries its own table and recurses; #435
  chose a command instead (`board_members()`), so no such helper exists.
  Measured, not assumed: a policy calling a function in a private schema requires the **calling**
  role to hold `USAGE` and `EXECUTE` or the query dies with `permission denied for function`, so
  such a helper can never be hidden from `authenticated` — only from `anon`. What actually keeps a
  schema off the Data API is `[api] schemas` in `config.toml`; PostgREST refuses an unlisted schema
  with `PGRST106` even for `service_role`.

The Board tables grant **nothing to `service_role`**, and almost nothing to anyone — a deliberate
departure from the broader grants on `tasks`/`user_settings`. Authenticated Task INSERT/UPDATE
grants are column-scoped as described below. Membership
administration carries invariants a direct table write cannot enforce, so `board_memberships` has no
INSERT grant or policy at all and never will have a self-serve one. What has since been added to
`boards` is three things, and the asymmetry between them is the point:

- **Deletion is a command, and no API role holds `DELETE` (#399).** This bullet used to read
  "`grant delete`, with an Owner-only DELETE policy … the policy is the whole boundary there", and
  the reasoning was that deletion writes one row while the contents follow through
  `on delete cascade`, so there was nothing to make atomic that Postgres was not already making
  atomic. **Attachments broke that premise.** A Board's files live in storage, outside the
  transaction, and the object policies authorize by matching the path's first segment against
  `board_memberships` — so once the Board row is gone, nobody can authorize the file delete ever
  again. The files must go _first_, which is exactly the ordering a plain DELETE cannot express.
  The `delete-board` Edge Function removes the objects and then the row; the grant is revoked so
  that path cannot be bypassed. `boards_delete_owner` is kept as defence in depth — the handler's
  service-role client bypasses RLS and checks Ownership itself, so the policy is what would still
  refuse a non-Owner if the grant ever returned. This restores the symmetry with `create_board`:
  creation is a command because a Board and its Membership must appear together, and deletion is
  one because they must disappear together, in order.
- **The deletion Edge Functions reach the Board tables only through `service_role`-only commands
  (#447).** "Nothing to `service_role`" above is literal, and `BYPASSRLS` skips policies, not
  privileges — so `delete-board` and `delete-account`, which used to read `board_memberships` and
  delete from `boards` through their service-role client, were `42501` on any database without
  legacy default privileges, and nothing tested them that way. They now call
  `is_current_board_owner` and `delete_board_as_owner` (which rechecks Ownership under the Board
  row lock, since the attachment sweep runs in between), and `account_deletion_plan`, which
  classifies each of an Account's Boards as `private`, `sole-owner-shared`, or `shared` exactly as
  `handle_account_deletion` does. `delete-account` refuses with **409 `sole-owner` before sweeping
  anything** — checked only by the trigger, the sweep would already have deleted the private Boards'
  files when the deletion was refused. `tests/rls/deletion_commands.test.ts` calls all three as
  `service_role`, checks the plan against the real trigger, and fails if any Edge Function reads a
  Board table directly again.
- **`grant update (name)`, with an Owner-only UPDATE policy.** Column-scoped for the same reason as
  `board_memberships.default_view` and `account_profiles.display_name`: RLS cannot express "only
  this column changed", because a policy cannot see the old row. The grant is what keeps `id`,
  `created_at`, and `updated_at` out of reach; the policy only decides whose rows are in scope, and
  neither half substitutes for the other. `boards_update_owner` carries a `with check` that is
  **redundant today** and says so in the migration — `name` appears in neither predicate, so no
  update exists that `using` admits and it rejects. It is there because that is a property of the
  grant rather than the policy, and a later `grant update (id)` would make it the only thing
  stopping a Board being renumbered out of its Owner's reach.
- **Creation is still not a grant.** `create_board` is an RPC because a Board and its Owner
  Membership must appear together and no client-writable Membership INSERT can be made
  non-escalating.

**Deleting a Board destroys everything in it, and no policy says so.** `tasks.board_id`,
`labels.board_id`, and `board_memberships.board_id` are each `on delete cascade`, and referential
actions are **not** subject to RLS — they run as the referencing table's owner — so the caller's
policies on `tasks` and `labels` neither permit nor prevent any of it. The `delete-board` command's
Owner check is what stands in front of the lot, with `boards_delete_owner` behind it. `tests/rls/board_deletion.test.ts` asserts the cascade
actually reaches every child table rather than assuming it, and that the blast radius stops at the
Board deleted.

Deleting your **last** Board is allowed: zero Boards is a legitimate domain state that
`resolveSelection` already returns null for, and `BoardPage` renders `NoBoards` for it. That branch
is load-bearing rather than defensive — `useTasks` receives an empty board id, loads nothing, and
reports no error, so without it the screen is a board with no tasks, which is indistinguishable from
real data loss. A failed directory load with no snapshot also leaves the selection null, so that
branch checks the directory's `error` first and shows `ErrorScreen` with Retry instead (#629):
"No boards yet" there would read as data loss and invite a duplicate Board.

Deletion is deliberately **not** guarded against a Board other people are members of, unlike
`handle_account_deletion`: there the account is leaving and destroying other members' content is
not its call, whereas here the caller is the Owner and that is what Ownership means.

Practical consequence for fixtures: a test that reaches for the service client to create a Board
gets a permission error; seed through direct SQL or `create_board`, never by widening the grant.

## Attachments are a Board-scoped command (#400)

Attachment reads and deletes follow current Membership, but uploads do not write Storage directly.
Supabase Storage checks INSERT RLS before authoritative object metadata exists and completes the
write as its superuser, so a client-supplied size cannot safely enforce an aggregate quota. The
`upload-attachment` Edge Function is therefore the only writer: it authenticates first, detects
PNG/JPEG/GIF/WebP/PDF from the bytes, then calls the service-role-only
`reserve_attachment_upload` RPC before uploading with the service role. Authenticated users have
no `storage.objects` INSERT or UPDATE policy.

The reservation command verifies an Owner or Editor Membership and serializes by Board with a
transaction advisory lock. Its 100 MiB / 1,000-object limits count authoritative
`storage.objects.metadata` plus recent reservations whose object has not landed yet; an object and
its matching row are counted exactly once, while storage orphans still consume quota. A failed
upload calls `cancel_attachment_upload`, which removes the reservation only when the object is
absent—important when Storage reports an error after committing the bytes.

Direct `task_attachments` INSERT remains only for Undo. Its policy requires the generated object
path to exist already and the row's size and MIME to match Storage metadata exactly. This preserves
restoring a cascaded row with its original id without reopening a client upload path.

**An object is readable only while a row names it.** `attachments_select_member` requires a
`task_attachments` row for the object's path as well as current Membership of its Board. Deleting a
Task cascades the rows and deliberately leaves the files for Undo, and on a Shared Board those
files would otherwise stay listable and downloadable by every member, including one invited after
the delete. Two things follow, and both are easy to undo by accident:

- The restore check cannot run as the caller, who can no longer see the orphan. It lives in
  `app_private.attachment_object_matches`, a definer helper the INSERT policy calls.
- Storage resolves what to delete under the caller's SELECT policy, so `removeAttachment` removes
  the **object first, then the row**. Row first strands the file where only a service-role sweep
  reaches it.

**Row-less objects are erased by a daily sweep.** `pg_cron` calls the `sweep-attachments` Edge
Function at 03:47 UTC with the cron bearer secret. The function asks
`collect_attachment_orphans` which paths to remove and deletes exactly those through the Storage
API, since Supabase forbids direct DML on the storage tables. The command never offers an object on
the call that first sees it without a row: it records the path in
`app_private.attachment_orphan_marks` and offers it on a later run, after an hour's grace, so an
Undo in progress cannot lose its file. A restored row withdraws the mark. In practice a deleted
Task's files are gone within two days. The Board sweep in `delete-board` and `delete-account` is
unchanged and still removes everything under a Board's prefix at once.

**Task attribution is stamped by the database (#291).** The invoker trigger
`stamp_task_attribution` sets `author_id = auth.uid()`, `author_kind = 'author'`, and `revision = 1`
on INSERT; every UPDATE increments the stored revision, and both paths stamp `last_editor_id`.
Administrative writes without an authenticated user stamp a null editor. Existing attribution is
not backfilled: Board containment cannot establish historical authorship. Revision records writes;
the client enforces compare-and-swap on editor saves (#433), rejecting a save made against a
stale revision; see [Client state and realtime sync](state-and-sync.md).

Authenticated INSERT/UPDATE grants match the `taskToRow` payload exactly, including `id` for
PostgREST upserts and excluding attribution and database timestamps. `recur_weekdays` and
`recur_count` joined the grant a release ahead of the client — see [Recurrence](recurrence.md) for
what `taskToRow` now sends. Grants can run ahead of the payload; they must never fall behind it — a
column the payload names and the grant omits is a `403` on every write, which is the whole reason
the grant half of a column-half-only migration cannot be deferred to the client's release.
**`tasks.board_id` is immutable.** `board_id` must stay in the UPDATE grant because client writes
resend the whole row, and `tasks_update_editor` is satisfied by a caller who can edit both Boards,
so one UPDATE could otherwise move a Task from a private Board to a shared one. The
`tasks_enforce_board_immutable` trigger (`public.enforce_task_board_immutable()`, owner-only,
security invoker) refuses any change with errcode `23514` and message `task-board-immutable`, ahead
of the policy's `42501`. No feature moves Tasks between Boards. Covered by
`tests/rls/task_board_immutable.test.ts`.
**Leave `author_id` untouched in the UPDATE trigger:** the grant prevents client forgery, while the
foreign key must still be able to SET NULL when an author deletes their account. `tests/rls/task_attribution.test.ts` covers canonical
writes and upserts, protected-column forgery, account deletion, and concurrent revision increments.

## The calendar feed's capability token (#277)

`board_memberships.ical_token uuid not null default gen_random_uuid()`, unique-indexed, backs a
read-only iCalendar feed of one Board. The endpoint shipped (v1.14.22) before any UI to discover or
rotate a URL; the UI landed in v1.15.0 as `CalendarFeedPanel`, reached from a "Calendar feed…"
button on every Board row in Settings → Boards for every role, Viewer included. The client seam
(`src/board/calendarFeed.ts`) reads the token only when the panel opens and holds it only in
component state — deliberately not part of `useBoardDirectory`, whose directory is snapshotted to
`localStorage` for offline boot, so the token must never be written there. It lives on the
Membership rather than the Board or the Account for the reason argued throughout this file:
`ical_feed(p_token uuid)`
(`security definer`, granted to `service_role` alone — no other role may call it) resolves the
token to a Membership with `ended_at is null`, so **ending a Membership revokes its feed for
free**, and rotating one member's token (`rotate_ical_token(p_board_id uuid)`, `security definer`,
granted to `authenticated`, the caller's own current Membership only, no account parameter — the
same shape as `create_board`) never touches another member's URL. An unknown token and a revoked
one both resolve to NULL from `ical_feed`, so the `ical` Edge Function
(`supabase/functions/ical/`, `verify_jwt = false` since a calendar client cannot sign in) answers
both with the same 404 and `Cache-Control: no-store`, and never logs the token. The feed carries
the Board's scheduled, unarchived Tasks — completed included, archived and Inbox Tasks excluded,
hidden Series definitions excluded since their Occurrences already carry the schedule — alongside
the Board name and Account Timezone. `supabase/functions/_shared/ics.ts` also asks subscribers to
re-fetch hourly, as `REFRESH-INTERVAL;VALUE=DURATION:PT1H` (RFC 7986) and the older
`X-PUBLISHED-TTL:PT1H` that Outlook and Apple Calendar read. Both are requests: Google Calendar polls
on its own schedule and may ignore them. A successful response carries
`Cache-Control: private, max-age=300` (`private` because it is one capability's view of one Board),
which the hour hint deliberately stays above.

**`ical_token` rides on the table's existing `board_memberships_select_own` policy, with no
column-level withholding of its own.** #279's planned co-member clause, letting a Viewer see who
else is on their Board, would — written as the obvious `board_id in (select ...)` addition to that
policy — hand every member every other member's token too: a working read capability for a Board
they may later be removed from, since the token does not die with _their_ Membership ending, only
with its own. Withhold the column first — a column-scoped SELECT grant, or move the token behind a
command — before adding that clause. `tests/rls/ical_feed.test.ts` pins the policy's exact current
shape as a tripwire for this, not as documentation to remember by hand.

## Co-members are read through a command, not a policy (#435)

Sharing needs every member to see who else is on the Board, and the answer is **not** a co-member
clause on either base table. `board_memberships` would leak the feed token above, and the domain
model shows email addresses to **Owners only** — email lives in `auth.users`, which no `public`
policy can reach. So `board_members(p_board_id uuid)` (`security definer` in `public`, empty
`search_path`, `authenticated` only, no account parameter) returns exactly seven columns for the
Board's **current** Memberships: membership id, account id, role, Display Name (from
`account_profiles`, `''` when unset), joined time, email — NULL unless the caller is a current
Owner — and, since #489, the Owner-private `nickname` (see member labels below). It is ordered Owners, Editors, Viewers, then by join time. A caller with no current
Membership — ended, never joined, or a Board that does not exist — gets an empty set and cannot tell
those apart, matching `NO_CAPABILITIES`. Both base tables stay own-rows only, and
`tests/rls/board_members.test.ts` asserts that as well as every role's view, the column set, and
the anon/service-role refusals.

The client seam is `src/board/boardMembers.ts` (`listBoardMembers`, in the Board command outcome
vocabulary; an empty answer is `membership-ended`, since a current member always sees their own
row). It drops a role it does not recognize rather than defaulting it, and it is deliberately not
snapshotted: a stale list of who can read a Board is worse than none.
`fakeListBoardMembers` applies the same email rule for tests of callers.

**The Display Name is written from Settings → Profile (#475) and from `/invite` (#476), both through
`src/data/accountProfile.ts`.**
That module is the only client code that touches `account_profiles`: it reads and updates the
caller's own row, which the own-row UPDATE policy and the `display_name`-only column grant already
confine. The schema had both since the Board foundation, but no client path wrote the column, so
every member of a shared Board read as "Unnamed member" until #475. A name is trimmed and capped at
80 code points to match the `char_length` CHECK. An UPDATE that matches no row counts as a failure,
because PostgREST reports a write that RLS filtered out as zero rows rather than an error. Nothing
caches the name: `board_members()` reads it live, so a Board picks up a rename on its next load.

`InvitePage` asks only an Account whose stored name is empty, and the field is optional. It saves
the name **before** `accept_invitation`, so the member is never listed unnamed and the Owner's
records of the join carry it; a failed save stops the join rather than joining unnamed behind the
user's back. A name it cannot read skips the prompt, because the prompt is a courtesy and must
never block joining.

## Member labels are Owner-private and outlive the Membership (#477, #489)

An Owner can give another member a **label** on one Board, a private name for them there. The
maintainer's decisions (recorded on #477) shape every part of it:

- **Only current Owners set or see a label,** and the labelled person never sees their own, even as
  an Owner. Board Activity Records keep the actor's own Display Name.
- **A label is remembered across leaving and re-invitation.** A re-invite creates a new Membership
  row, so the label cannot live on `board_memberships`. It lives in
  `board_member_labels`, keyed by `(board_id, account_id)` and cascading from the Board and the
  Account. Keeping it off `board_memberships` also leaves that table's own-rows policy, which
  guards the calendar-feed token, untouched.
- **Written only by `set_member_label(p_membership_id, p_nickname)`.** It takes the Board row lock
  like the commands below, refuses non-Owners (`not-owner`) and an ended target (`member-ended`),
  and refuses a label on your own Membership or over 80 code points (`invalid-label`). A blank label
  deletes the row. The table has SELECT for both API roles, as every public table does, behind an
  Owner-only policy that also excludes rows about the caller, and no write grant.
- **Read through `board_members()`**, whose seventh column `nickname` is filled only when the
  caller is a current Owner and the row is not their own. That is the same shape as `email`, so
  `memberName()` can prefer it without a client-side role check. `fakeListBoardMembers` applies
  both rules for tests of callers.
- **Not in `supabase_realtime`.** Labels are read when the member list loads.
- `tests/rls/board_member_labels.test.ts` pins each rule, including a label returning after
  `remove_member` and a fresh Membership.

## Membership administration is three commands under the Board row lock (#438)

A Membership changes after it exists only through `change_member_role(p_membership_id, p_role)`
and `remove_member(p_membership_id)` (current Owners only) and `leave_board(p_board_id)` (any
current member) — `security definer` in `public`, empty `search_path`, `authenticated` only, no
account parameter. Memberships are **ended, never deleted** (`end_reason` `removed`, or `left`
when an Owner removes themselves or anyone leaves), so `board_memberships_select_own` still shows
the ended row to its account, which is what #439's live revocation listens for (see [Client state and realtime sync](state-and-sync.md)).

**The invariant is that a Board always has at least one current Owner, and it is a concurrency
property.** Two Owners demoting each other, or both leaving, each see "another Owner exists" if
they read at the same time. Every command therefore takes `select … for update` on the Board row
_first_ — the lock `handle_account_deletion` also takes — and only then reads the Memberships, so
the second of two racing commands reads the first one's result and refuses.
`tests/rls/membership_administration.test.ts` races both cases, and was checked to **fail** with the
lock removed; two sequential calls would pass against a command that forgot it. The sole member of
a Private Board cannot leave it either (that would strand it unreachable): deleting is the way out.

Refusals raise a stable token as the error message — `last-owner`, `membership-ended` (the
**caller** has no current Membership, which is also the answer for an unknown Membership id, so ids
cannot be probed), `not-owner`, `member-ended` (the **target** already ended), `invalid-role` — and
`src/board/memberAdmin.ts` maps them to Board outcome reasons. An ended Membership loses the Board,
its Tasks, Labels, attachment rows, member list, and calendar feed at once, because every one of
those is already scoped to current Membership; the test asserts each.

The UI is `MembersPanel`, a "Members…" control on every Settings → Boards row, shown **only** when
the `board-sharing` feature flag is on. Every member sees the list and may leave; role selects and
Remove appear only where `capabilitiesFor(role).manageMembers`. A change to the caller's _own_
Membership reloads the Board Directory, since every capability derives from the role it holds. The
panel never predicts `last-owner` — only the server holding the lock knows — it renders the refusal.

## Every member exports; each export is a Board Activity Record (#442)

`exportBoard` is every role's. The Owner-only rule never protected anything, because content possession is
trusted at Membership granularity. Its real argument was auditability, and that is now real on its
own: `record_board_export(p_board_id)` (`security definer`, `authenticated` only, current members
only) writes a row to `public.board_activity_records` stamped with `auth.uid()` and the caller's
Display Name at that moment, and `DataSection` calls it **before** producing the file, refusing
to download if it fails. The table is the general Board Activity Record: immutable (no UPDATE or
DELETE grant for anyone, no direct INSERT), Owner-visible through RLS, and gone with its Board.
`kind` admits only `board-exported` today; membership and invitation events can join it later.
`tests/rls/board_activity_records.test.ts` covers stamping, the preserved name, the non-member
refusal, Owner-only reads, and immutability.

## The Assignee is a current member, enforced and cleared by triggers (#440)

`tasks.assignee_account_id` names the one current member of the Task's Board doing it, or is NULL.
A foreign key cannot say "current" (Memberships keep history), so two `security definer` triggers
do:

- **`tasks_enforce_assignee`** (`enforce_task_assignee`) refuses `assignee-not-member` when the
  assignee — or the Board — changes to someone without a current Membership there. It must be a
  definer: the caller sees only their own Membership row, so it could not see the co-member it is
  checking. An unchanged assignee on an update is not re-checked.
- **`board_memberships_clear_assignments`** (`clear_ended_member_assignments`) nulls an Account's
  assignments on a Board in the same statement that ends its Membership there — removal, leaving,
  or account deletion — so an ended member never holds work, even briefly. Their assignments on
  other Boards are untouched.

Assignment grants nothing: no policy reads the column. It is **Series Content** (ADR-0002), so
`makeInstance` copies it to new Occurrences, and `insert_materialized_occurrences` was recreated
with the column in its explicit list. It is **not in the export file**: an account id means nothing
on another Board, so export omits it and import arrives unassigned (see [Labels](labels.md)).

In the app, `BoardPage` fills `BoardMembersContext` from `board_members` **only** when the
`board-sharing` flag is on. Every Assignee control — the editor's picker, a card's initials, the
"Assigned to me" filter (`FilterQuery.assignedTo`) — renders only when more than one member is on
the Board, so Private Boards look exactly as before. One deliberate exception (#508): a Board that
goes private keeps any assignment to its remaining member, because the server clears an Assignee
only when that member leaves. The card hides it (#506), and the editor shows one muted line saying
the task was assigned while the Board was shared. It appears only for a task with an `assigneeId`,
and only when exactly one member is listed (sharing on), so a Board that was never shared sees
nothing new. Covered by `tests/rls/task_assignee.test.ts` and `src/components/assignee.test.tsx`.

## Board Invitations: a link, a verified email, and limits enforced under the lock (#436)

`public.board_invitations` and its commands shipped dark; the UI landed with #437 and the
`board-sharing` flag has been on since 2026-09-29. The commands still hold with the flag off.
Delivery in v1 is an **Owner-delivered link** — the app sends no email (app-sent invitation
email was considered in #444 and closed as not planned), and the row is the same whichever way
it is delivered.

- **`create_invitation(board, email, role)`** (current Owner only) returns a token **once**: 32
  bytes from `extensions.gen_random_bytes`, base64url. Only `sha256(token)` is stored
  (`invitation_token_hash`), so nothing can read a token back. The hash is visible to the Board's
  Owners through RLS, which costs nothing because it cannot be inverted. The offered role is
  `editor` or `viewer`: an invitee becomes an Owner by promotion after joining, so only people
  already on the Board can hand out Ownership.
- **Limits, under the Board row lock:** at most 20 pending, unexpired Invitations per Board, and at
  most 50 created per Account in any rolling 24 hours (across Boards, whatever became of them).
  Also refused: an email that already has a current Membership, and a second pending Invitation
  for the same email. The test for the per-Board cap races two sessions at 19 pending, and it was
  checked against a mutation that removes the lock. **A sleep put in place of a lock proves
  nothing**: both calls sleep side by side and then run the short critical section milliseconds
  apart. The mutation has to widen the window _inside_ it, between the count and the insert.
- **The token is not a bearer credential.** `invitation_preview`, `accept_invitation`, and
  `decline_invitation` each re-read the caller's email from `auth.users` (`caller_verified_email`)
  and refuse `email-unverified` or `email-mismatch` before doing anything. The preview is
  `authenticated`-only, so a Board's name never reaches a signed-out visitor holding a link.
  Acceptance is an explicit command that creates the Membership in the offered role and settles
  the Invitation; it is single-use, and an Invitation for someone already on the Board just
  settles.
- **Retention:** pending Invitations expire after 14 days. The daily `expire-board-invitations`
  cron job (03:41 UTC) marks them `expired` and nulls `target_email` 30 days after any terminal
  state; the row stays as the record. The private decision called for a CHECK constraint here, but
  Postgres evaluates a CHECK only when a row is written, so it cannot enforce a time-based rule. The
  job is the mechanism, and `tests/rls/board_invitations.test.ts` runs it and asserts the outcome.
- **An Invitation is only as good as its issuer's Ownership.** `accept_invitation` never reads
  `invited_by`, so the `board_memberships_revoke_invitations` trigger revokes an Owner's pending,
  unexpired Invitations on a Board the moment that Ownership ends: removal, demotion, leaving, or
  account deletion, and any later path that updates the Membership. Each of those already holds
  the Board row lock that acceptance takes. The pending list in Members names each issuer and is
  reread whenever the member list changes. `tests/rls/invitations_end_with_ownership.test.ts`
  covers all four paths.
- **Lock order: the Board, then the Invitation.** Everything that writes an Invitation takes the
  Board row lock first; `accept_invitation` finds the Board without a lock, locks it, then locks
  and checks the Invitation. The reverse order deadlocked against the trigger above, which on
  account deletion would abort a deletion whose attachment files were already swept.

Only the Board's current Owners can SELECT its Invitations, which is exactly the domain model's
"pending invitation emails are visible only to Owners". Nobody holds a write grant. Refusals are
stable tokens listed in the migration's header for #437's adapter to map.

## Account administration and feature flags

`user_roles` is Account-scoped; an `admin` row is assigned and revoked through SQL only. Even
admins have no Data API write grant on this table. Users read only their own row. The
`app_private.is_admin()` policy helper takes no account parameter, uses an empty `search_path`,
and checks the live role rather than JWT claims. Revocation therefore applies to the next flag
write without waiting for token refresh. Both its ACL and schema reachability are pinned in
`tests/rls/baseline.test.ts`.

Authenticated users read `feature_flags`; admins create, update, and delete definitions. Flags
control UI rollout only: every protected operation still needs its own RLS policy. Neither table
joins the realtime publication or offline snapshots. `src/access/useRole.ts` and `useFlags.ts`
provide session-scoped hints, refreshing on focus, reconnection, session change, and every minute.
Signed-out, offline, failed, and missing reads default to no admin role and disabled flags. See
[the administration runbook](../runbooks/roles-and-feature-flags.md) for SQL seeding and usage.

### The admin dashboard: counts, never content (#274)

`/admin` (`src/pages/AdminPage.tsx`, reached from a Settings link shown only to admins) reads
through `src/admin/adminApi.ts` and two `security definer` RPCs in `public`: `admin_stats()`
(Account, Board, and Task totals plus a 30-day UTC series) and `admin_users(page_limit,
page_offset, search, sort_key, sort_desc)` (email, sign-up and last sign-in dates, MFA enrolment,
admin role, and counts of owned Boards and Tasks, at most 100 rows per page). **No per-Account Task content is reachable, by
design**: an admin dashboard on a personal task board is the easiest place in this codebase to
build a surveillance surface, so neither function may ever select a title, description, checklist,
label, or day. Task counts exclude hidden Series definitions, which `admin_stats()` reports apart.

**Search and sort run in SQL (#471).** `search` is a case-insensitive email substring whose LIKE
wildcards are escaped, so it always matches literally; `sort_key` is an allow-list (`joined`,
`last_sign_in`, `boards`, `tasks`), anything else is refused with `22023`, and the order is
chosen by `case` expressions rather than built from the input. Never-signed-in accounts sort last in
both directions, `id` is the final tie-breaker so pages are stable, and `total_count` counts the
filtered set. The three parameters default to the old behaviour (newest first, unfiltered), so a
client still sending only the paging arguments keeps working.

Both RPCs call `app_private.require_admin_session()`, which refuses with `42501` unless the caller
holds a live admin role, the session JWT is `aal2`, **and** a verified factor existed before that
session began (`auth.sessions` via the JWT's `session_id`). The last clause is not redundant: an
Account with no verified factor can enrol one from a password-only session, and verifying it raises
that same session to `aal2`, so a stolen session could otherwise mint its own second factor. A
factor added mid-session counts only after a fresh sign-in. What no check can stop is a stolen
password for an admin with no factor, so the runbook requires a verified factor before the role is
granted. The helper has no grants, because only the definer bodies call it. The page's role check
is cosmetic; it renders the database's refusal as a two-factor explanation. Flag toggles on the
page use the ordinary `feature_flags` update policies (admin role, no two-factor requirement), and
creating or deleting a flag stays in SQL.
`tests/rls/admin_dashboard.test.ts` enrols a real TOTP factor and signs in again to reach `aal2`,
then proves the anonymous, member, password-only-admin, and self-enrolled-session refusals, exact count deltas, the returned column set,
paging bounds, and immediate revocation.

## The app layer matches it

`BoardDirectoryProvider` (`src/board/BoardDirectoryProvider.tsx`, mounted
above `<Routes>` beside `SettingsProvider`, see
[Client state and realtime sync](state-and-sync.md)) loads the signed-in Account's current
Memberships joined to their Boards, resolves which one is open (`resolveSelection()` in
`src/board/selection.ts`), and exposes it as `useBoardSession()`'s `board` + `can` — the first real
caller of `src/board/role.ts`'s capabilities. `useTasks` takes a `boardId` and loads/writes
`.eq('board_id', boardId)`; `taskToRow(task, boardId)` sends only `board_id` (`user_id` stopped
being written in #199 — see [Labels](labels.md)); offline board snapshots are keyed per
Board; realtime filters on `board_id`; and `DataSection`'s import/export is scoped the same way.

**Client-side scoping is still not the boundary — it just no longer disagrees with it.** Everything
above narrows what the client _asks_ for; RLS narrows what the server _allows_, and since the
cutover the two agree. `src/board/role.ts` says so in its own header, and it matters: a capability
returning `true` grants nothing, and a `board_id` the caller cannot reach is now refused by the
database rather than merely absent from the UI.
