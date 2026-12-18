# Magic Agenda Domain

Magic Agenda organizes personal and shared work on Boards. This glossary names the concepts whose
meaning must stay consistent across the product, documentation, and code.

## Board content

**Board**:
A workspace that owns its Tasks, Recurring Series, and Label vocabulary.

**Task**:
A unit of work contained by one Board. Every Task is either standalone or an Occurrence of a
Recurring Series, and may be Unlabeled or assigned one Label.
_Avoid_: item, entry, to-do

**Board Activity Record**:
An immutable, Owner-visible account of a governance-sensitive action on a Board, naming who did it
and their Display Name at the time. Exports are recorded today. It is not a history of content
edits.
_Avoid_: audit log, activity feed, Task history

**Assignee**:
The one current member of a Task's Board who is doing it, or no one. It is attribution, not
authority: being the Assignee grants nothing, and ending the member's Membership unassigns them. It
is Series Content, so an Occurrence inherits it from its Series. It stays out of the export file,
because a person means nothing on another Board.
_Avoid_: owner, responsible, delegate

**Display Name**:
The one name an Account chooses for itself, shown to the members of every Board shared with it: in
the Members list, on Tasks it is the Assignee of, and to Owners in Board Activity Records. It is
optional; an Account without one shows as "Unnamed member". Only the Account itself can set it, in
Settings → Profile or, when it has none, while accepting a Board Invitation.
_Avoid_: username, nickname, handle

**Scheduled Day**:
The calendar day a Task is planned for, or absent while it is in the Inbox. It anchors the Task's
Due Moment, is freely changed by rescheduling, and is never an identity.
_Avoid_: task date, origin date

**Schedule Placement**:
Where a Task sits on its Board: its Scheduled Day or Inbox state, plus its relative manual order
within that placement and within its Workflow Status. Rescheduling changes placement and the
derived Due Moment.
_Avoid_: due date, calendar container

**Inbox**:
The state of a Task that has no Scheduled Day. It is a property of the Task, not a container that
holds it; an Inbox Task has no Due Time, Due Moment, or Reminder.
_Avoid_: backlog, unscheduled list

**Due Time**:
An optional local clock time by which a Task is due on its Scheduled Day. Without one, the Task is
due at the end of that day; it is never a separate scheduled start time.
_Avoid_: scheduled time, at time

**Due Moment**:
The deadline formed from a Task's Scheduled Day and Due Time in one Account's Timezone. It is the
instant at the named Due Time, or the first instant of the next local day when no Due Time exists,
and does not exist for an Inbox Task.
_Avoid_: due date, independent deadline

**Reminder**:
A notification an Account elects to receive before a Task's Due Moment. It is derived per Account
from the Task's schedule and that Account's reminder preference. On a Board more than one person is on, a Task
reminds only its Assignee, or, when unassigned, the members who opted in for that Board.
_Avoid_: alarm, Board reminder

**Daily Agenda**:
An email an Account elects to receive once per local day at an hour it chooses, listing the
not-Completed Tasks that would remind it which are scheduled for that day or already Overdue. It is
never tied to one Task's Due Moment, so it is not a Reminder.
_Avoid_: digest, daily summary, email reminder

**Overdue**:
The state of a Task that is not Completed and is later than its timed Due Moment, or has reached its
untimed Due Moment, in the viewing Account's Timezone.
_Avoid_: past day, late flag

**Timezone**:
The Account preference that defines how its local calendar dates, clock times, and day boundaries
are interpreted for Scheduled Days, Due Times, Overdue, and Reminders.
_Avoid_: Board timezone, device offset

## Workflow and completion

**Workflow Status**:
A Task's current stage of work: To Do, In Progress, or Completed. A Task has exactly one Workflow
Status, and Completed is left only through Reopening.
_Avoid_: done flag, completion flag

**Completion**:
The transition of a Task from To Do or In Progress to Completed. Completing every Checklist Step
never completes the Task itself.
_Avoid_: Done, Finished

**Reopening**:
The transition from Completed to the Task's most recent non-Completed Workflow Status, unless an
explicit destination chooses To Do or In Progress. It clears Completed At and returns an Archived
Task to the active Board.
_Avoid_: mark not done, uncomplete

**Completed At**:
The time of a Task's current Completion. It exists only while the Task is Completed; Reopening
removes it, and a later Completion establishes a new one.
_Avoid_: done time, finished at

**Archive**:
The retained state of a Completed Task that is no longer shown on the active Board. Archive never
deletes the Task or changes Completed At, and an Archived Occurrence still occupies its Occurrence
Date.
_Avoid_: hide, delete

**Completion History**:
The Board-owned collection of Tasks currently Completed, including Archived Tasks, organized by
Completed At. It is not an event or audit log; a Reopened or deleted Task leaves it.
_Avoid_: completion ledger, activity log

**Throughput**:
The number of Tasks on a Board whose current Completed At falls within a period. Each standalone
Task or Occurrence counts once, and Checklist Steps never count.
_Avoid_: completed Steps, completion events

**Completion Streak**:
Consecutive calendar days, interpreted in the viewing Account's Timezone, on which a Board has at
least one Task with a current Completed At.
_Avoid_: activity streak, checklist streak

## Recurrence

**Recurring Series**:
A Task that repeats under one Recurrence Rule, appearing on its Board only as its Occurrences. A
standalone Task becomes a Recurring Series when a Recurrence Rule is added to it, and a Series ends
when its Recurrence Rule is removed — it produces no further Occurrences, and which of the ones it
has already produced survive depends on the editing scope the removal was made under.
_Avoid_: template, parent task, repeating task

**Recurrence Rule**:
The schedule of a Recurring Series: how often it repeats, from which date, on which weekdays, until
when or for how many Occurrences, and which dates are excluded. A Rule may end on a date, after a
number of Occurrences, or not at all.
_Avoid_: recurrence pattern, repeat config, schedule

**Start Day**:
The Scheduled Day of a Recurring Series' first Occurrence, which also fixes the Rule's phase — which
dates an interval lands on, and where each week begins for a Rule that names weekdays. A weekly Rule
always repeats on its Start Day's weekday, whether or not that weekday is among the ones named.
_Avoid_: anchor, series start, first date

**Occurrence**:
A single Task that a Recurring Series produces for one Occurrence Date, edited, rescheduled,
completed, and deleted independently of every other Occurrence. An Occurrence whose Series no
longer exists is a standalone Task.
_Avoid_: instance, materialized task, child task, repeat

**Occurrence Date**:
The date within a Recurring Series that an Occurrence represents. Fixed for the life of the
Occurrence and unchanged by rescheduling, so it — not the Scheduled Day — is what identifies an
Occurrence within its Series.
_Avoid_: origin date, series date

**Excluded Date**:
An Occurrence Date a Recurring Series no longer produces, because its Occurrence was deleted. A
Series never regenerates an Occurrence on an Excluded Date.
_Avoid_: skipped date, cancelled occurrence, exception date

**Series Content**:
The shared substance of a Recurring Series — what the work is — carried by every Occurrence it
produces. A Recurring Series owns one copy of it, and changing it can be applied to the whole
Series ahead.
_Avoid_: template fields, shared fields, parent content

**Occurrence State**:
What a person has done to one Occurrence: its workflow status, which of its Checklist Steps are
complete, and whether it is pinned. It belongs to that Occurrence alone and is never shared with
the Recurring Series or with any other Occurrence.
_Avoid_: instance state, per-occurrence fields, progress

**Occurrence Placement**:
One Occurrence's Schedule Placement. It belongs to that Occurrence alone, so moving one Occurrence
never moves another.
_Avoid_: position, ordering, layout

**This Occurrence**:
The editing scope that changes one Occurrence and nothing else. It is available for any change, and
it is the only scope that can change Occurrence State or Occurrence Placement.
_Avoid_: single, this one only, just this

**This and All Future**:
The editing scope that changes Series Content or the Recurrence Rule for the edited Occurrence, every
later Occurrence, and every Occurrence the Series has yet to produce. It overwrites Occurrences that
were customized individually, and it never changes Occurrence State or Occurrence Placement.
Removing the Recurrence Rule under this scope ends the Series at the edited Occurrence: earlier
Occurrences are left alone, the edited Occurrence becomes a standalone Task, and no later Occurrence
survives or is produced.
_Avoid_: all following, the rest of the series, future only

**Checklist**:
The ordered list of Steps describing how a Task is carried out. On a Recurring Series it is Series
Content, so every Occurrence carries the same Steps.
_Avoid_: subtasks, todo list, sub-items

**Step Completion**:
Which of an Occurrence's Checklist Steps are done. It is Occurrence State, so completing a Step on
one Occurrence never affects another, and editing a Series' Checklist preserves the completion of
every Step that survives the edit.
_Avoid_: checklist progress, subtask status

## Classification and appearance

**Label**:
A Board-owned classification that may be assigned to a Task. Label names preserve display casing
but are trimmed and unique without regard to case within their Board; deleting a Label leaves its
Tasks Unlabeled.
_Avoid_: Category, tag

**Seeded Label**:
An ordinary Label created with a Board to provide a useful starting vocabulary. Seeded Labels have
no permanent or privileged status and may be edited or deleted.
_Avoid_: Built-in category, system label

**Unlabeled**:
The absence of a Label assignment on a Task, not a special Label.
_Avoid_: Unlabeled label, default label

**Label Color**:
The visual accent belonging to a Label and communicating that Label's identity.
_Avoid_: Category color

**Note Color**:
The visual appearance of a Task's note or card. It carries no classification meaning and is
independent of Label Color.
_Avoid_: Label color, category color

**Theme**:
The look an Account chooses for its Boards: Cork, Neon-Brutalist or Aurora-Glass. It changes how
every Board appears to that Account and never changes a Board's content, so a Task looks different,
but stays the same, in each Theme.
_Avoid_: skin, style, "Neon" or "Aurora" as a Theme's name

**View**:
One of four arrangements of a Board's Tasks: Calendar, Week, Agenda or Kanban. Switching View
rearranges the same Tasks and changes none of them.
_Avoid_: mode, layout

**Kanban**:
The View that arranges a Board's Tasks in columns by Workflow Status.
_Avoid_: Board view, "Board" as the View's name

**Appearance**:
Whether the pages outside a Board are light or dark: System, which follows the device, Light or
Dark. It belongs to the device, not the Account, and never affects a Theme.
_Avoid_: theme, dark mode, color scheme
