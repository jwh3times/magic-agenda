### Changed

- **The last of the board's text glyphs are icons, and the controls they named have real names
  (#805).** The toolbar's buttons for the previous and next month or week were named only "‹" and
  "›"; on desktop and phones they are now named and titled "Previous" and "Next", and draw
  chevrons. The filter bar's bulk toggle is named "Select" (it was "☑ Select"), and the links back
  from Settings and Admin are named "Board" and "Settings" (they were "← Board" and "← Settings").
  Each now draws an icon beside its name, as do Settings, Assigned to me, Move up and Move down in
  Settings → Labels (which gain tooltips), and the drag preview's destination, which no longer
  starts with "→". The icons are drawn to the brand kit's grid and stroke, in the text colour
  around them, so they match every Theme.

### Fixed

- **On phones, the Inbox header works from the keyboard and says whether the Inbox is open
  (#805).** The header that collapses the docked Inbox under the Week was a click target only;
  it is now a toggle that Enter and Space work, and screen readers hear whether it is expanded.
  Its collapse arrow is an icon.

### Internal

- Ten icons the brand kit lacks (settings, four arrows, three chevrons, person and select) are
  drawn in `src/components/iconPaths.ts` and marked as drawn here. `Icon.test.tsx` gains a second
  glyph scan, failing if ⚙ ‹ › ← ▸ ▾ ↑ ↓ → 👤 or ☑ comes back in the seven components that drew
  them. The drag preview's destination carries a `drag-destination` test id, which the smoke E2E
  now finds it by.
