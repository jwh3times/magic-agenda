### Internal

- **The Daily Agenda's server side, not yet switched on (#770).** The Daily Agenda will be an email
  you can choose to get once a day, at an hour you pick, listing your open Tasks for that day and
  anything Overdue. This release adds everything behind it, but no one can turn it on yet, and
  nothing sends one. The Settings control, the schedule that runs the sender and the unsubscribe
  page come in a later release.
  - A new `daily_agenda_hour` setting per Account. Like Reminders, it needs a real timezone rather
    than Automatic.
  - Who a Task concerns on a shared Board is now one database rule, shared by Reminders and the
    Daily Agenda, so the two can't disagree. Reminders behave as before.
  - A server-only record of each Account's Daily Agenda per local day, which keeps it to one email a
    day, and a `daily-agenda` feature flag, off.
  - Two Edge Functions: `send-daily-agenda`, which sends through Resend with an idempotency key so a
    retry can't send twice, and `daily-agenda-unsubscribe`.

### Security

- **`daily-agenda-unsubscribe` is a public endpoint with no sign-in.** A link in each Daily Agenda
  carries a signed token that can do one thing: turn that Account's Daily Agenda off. Opening the
  link changes nothing, because mail scanners open links on their own; only a POST acts, which is
  what a mail app's one-click unsubscribe sends, and what the confirm page will send once it
  exists. Every bad token gets the same answer, so
  the endpoint can't be used to find out whether an Account exists.
