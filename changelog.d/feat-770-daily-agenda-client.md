### Added

- **The Daily Agenda: a once-a-day email of your Tasks (#770).** In Settings → Notifications, turn
  on **Email me a Daily Agenda**. Once a day, at the hour you pick (07:00 unless you change it), it
  emails your sign-in address that day's open Tasks and anything Overdue; a day with nothing to
  list sends nothing. On a shared Board it
  includes the Tasks assigned to you, and unassigned ones if you opted in. It goes by your Account
  Timezone, so it needs a specific timezone rather than Automatic; Settings says so when that's
  missing. You can always turn it off, whatever the timezone. For now it's switched on for admins
  first, and for everyone once the `daily-agenda` flag is on.
- **An unsubscribe page for the Daily Agenda.** The link at the bottom of each email opens
  `/unsubscribe`, which works without signing in. Opening the page changes nothing, because mail
  scanners open links on their own: only its **Turn off** button turns the email off.

### Changed

- **The Members-panel opt-in now covers both emails.** It reads "Include unassigned tasks on this
  board in my Reminders and Daily Agenda", because the same choice now decides both.
- **The Privacy page describes the Daily Agenda**: what it sends, that Resend handles Task titles,
  Board names and due times for it (never descriptions, checklists, Labels or files), and how to
  turn it off.

### Security

- **The unsubscribe token never reaches analytics or the address bar's history.** As with
  invitation links, a script that runs before anything else on the page takes the token out of the
  address bar and holds it in memory only, so neither the analytics beacon nor a later visit can
  read it.

### Internal

- **A schedule now runs the Daily Agenda sender every five minutes,** using the same stored address
  and secret as the Reminder schedule.
- **`useRollout(flag)` is the one place that decides "admins first, then the flag"**, for Board
  sharing and the Daily Agenda alike.
