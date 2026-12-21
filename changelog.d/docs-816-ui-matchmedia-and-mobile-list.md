### Docs

- `docs/agents/ui.md` now says why tests render the desktop layout: jsdom has a `matchMedia` that
  answers against a 1024px viewport, so the 760px phone query is false unless a test stubs it. It
  used to say jsdom has no `matchMedia` (#816).
- The list of components and pages that call `useIsMobile()` in `docs/agents/ui.md`, and the
  matching route in the Doc map (`docs/agents/docs.md`), now name all sixteen callers instead of
  eight (#816).
