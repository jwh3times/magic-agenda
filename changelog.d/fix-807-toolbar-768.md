### Fixed

- **The desktop toolbar no longer cuts off the month and Today in a narrow window (#807).** From
  just above phone width up to about 1,100px, the first row of the desktop toolbar ran past the
  header, so the month or week label was clipped and Today, and sometimes the arrows, were out of
  reach, in every Theme, in Calendar and Week. The row now wraps instead: the date controls move to
  a second line, joined by the View buttons in the narrowest windows. Wider windows look as before.

### Internal

- `smoke.spec.ts` gains a `desktop-width board` block: each Theme at 761px, the narrowest desktop
  width, and each View at 768px, checking that no layer of the Board overflows and that every
  toolbar control is wholly in view. The phone-width checks' `openBoard` and `expectNoOverflow`
  helpers move to module scope so both blocks share them.
