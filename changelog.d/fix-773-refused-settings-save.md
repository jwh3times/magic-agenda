### Fixed

- **Choosing Automatic for your Timezone while Reminders or the Daily Agenda is on no longer
  breaks every settings save that follows (#773).** Reminders and the Daily Agenda are sent by a
  server that has no browser timezone to follow, so the database refuses Automatic while either is
  on. Settings still offered it, showed it as chosen, and kept the old Timezone on the server. Every
  later change in that tab, such as the theme or the week start, was then refused too and lost
  without a word until a reload. Settings → Dates now greys out Automatic while either is on and
  says to turn them off in Notifications first.
- **A settings change the server refuses is now undone and announced, instead of looking saved.**
  The page goes back to the settings the server holds, and a message says the change wasn't saved,
  wherever it was made, the Board's theme switcher included. A change made while offline, or while
  the server can't answer, is still kept on this device as before.
