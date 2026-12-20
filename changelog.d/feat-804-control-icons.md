### Added

- **A recurring Task's card says it repeats (#804).** Every Occurrence of a Recurring Series now
  carries the brand kit's repeat icon beside its day, in all four Views and every Theme, with
  "Repeats" as a tooltip. Screen readers hear "Repeats" as part of the card. A standalone Task's
  card shows nothing new.

### Changed

- **The View switcher and more of the board's controls use the brand kit's icons (#804).** On
  desktop each View button shows its icon beside its name. On phones the four View buttons show
  only their icons, which leaves the toolbar more room; each is still named Calendar, Week, Agenda
  or Kanban, for screen readers and as a tooltip. The Inbox panel's header, the editor's Send to
  inbox, the toast's Undo, Archive and Unarchive in Settings → History, and Move in the bulk bar
  each gain an icon beside their unchanged name.

### Internal

- One shared screen-reader-only style (`src/theme/visuallyHidden.ts`) replaces the copies in the
  card and the admin daily chart.
- The E2E seed can add a Recurring Series with one Occurrence on the anchor day, and the board
  visual canaries use it, so each Theme's phone Calendar, and the Week and Kanban, show the
  repeat badge.
