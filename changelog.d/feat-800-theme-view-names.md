### Changed

- Each Theme and View now goes by one name everywhere. Settings and the command palette call the
  Themes Cork, Neon-Brutalist and Aurora-Glass in full, as the landing page does, and typing
  "Brutalist" or "Glass" in the palette finds them. The kanban View is "Kanban" (it was "Board")
  in the View switcher, the palette, the Settings default-view choice and the keyboard shortcuts
  help. Saved Themes and Views are unchanged and load as before.
- On narrow phones the Settings Theme switcher wraps onto a second row instead of breaking a
  Theme's name.
- The landing page's Theme section invites visitors to "Pick your style. Make it yours.", with a
  short example of moving a Task between days.

### Internal

- `src/lib/displayNames.ts` is the one list of Theme and View names; the number keys follow its
  View order. A smoke test checks the Theme switcher at 320px.
