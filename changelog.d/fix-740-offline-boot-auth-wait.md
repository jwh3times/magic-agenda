### Fixed

- **Opening the app offline after an hour or more away shows your saved Board straight away, not
  after about 25 seconds.** Sign-in tokens last an hour, and on startup the sign-in library first
  tries to refresh an expired one. With no network it retried for about 25 seconds while the app
  showed only a spinner. When the browser reports offline and this device has a saved Board, the
  read-only Board now opens without waiting. If the session turns out to need a two-factor code,
  the code prompt then takes its place. With a network connection but Supabase unreachable, the
  app still waits (#740).

### Internal

- **One offline-fallback check serves both `/` and the other signed-in pages.** Each used to keep
  its own copy of the condition. The fake auth gateway can now hold the startup session read
  open, and `src/auth/offlineBoot.test.tsx` uses that to cover the early Board and the ways a
  late session can end.
