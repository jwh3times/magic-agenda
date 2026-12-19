### Changed

- **The board's controls use the brand kit's icons, not text glyphs (#802).** Search, New task, the
  close buttons (the Task editor, the keyboard shortcuts help, a toast's dismiss, removing a
  checklist step, clearing a time), the completion and checklist ticks, the bulk-select badge, and
  the pin buttons and Pinned filter now draw the kit's search, add, close, done and pin icons.
  They are drawn in the text colour around them, so they match every Theme, and the card's pin
  button takes the card's own ink. The editor's "Inbox" button shows the done icon while the Task
  is in the Inbox.
- Buttons that show only an icon now show their name as a tooltip on hover: Pin or Unpin,
  Complete or Reopen, Close, Dismiss, Check item or Uncheck item, Remove item, and New task on
  phones. Screen readers hear the same names as before. The one exception is the editor's Inbox
  button, which is now announced as "Inbox" (it was "✓ Inbox").

### Internal

- One `Icon` component (`src/components/Icon.tsx`) draws the kit's UI icons inline, from path data
  copied from `design/brand-kit/ui/` into `src/components/iconPaths.ts`: no sprite and no icon
  library. Every icon is hidden from assistive technology, so the control around it carries the
  name. `Icon.test.tsx` fails if the replaced glyphs come back in the six components that used
  them.
