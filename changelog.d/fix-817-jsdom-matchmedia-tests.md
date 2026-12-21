### Internal

- The Appearance test helper's `uninstallAppearance()` puts jsdom's own `window.matchMedia` back
  instead of deleting it, so later tests in the same file no longer run without one, which no
  browser does. A new test checks it (#817).
- The `useMediaQuery` test for a missing `matchMedia` now removes it, so it covers the hook's
  guard: it used to pass only because jsdom's real `matchMedia` answers `false` at 1024px. A
  separate test asserts that desktop default. Test comments no longer say jsdom has no
  `matchMedia` (#817).
