### Docs

- The Doc map in `docs/agents/docs.md` now routes more files to the area guide that describes them,
  so a docs refresh finds the guide without searching (#814): the blocking `<head>` scripts
  (`public/auth-token-bootstrap.js`, `public/appearance.js`) to `pwa-offline.md`, `auth.md` and
  `ui.md`; `src/auth/` to `auth.md`; `tests/e2e/` and `scripts/a11y-baseline.ts` to `testing.md`;
  and `src/lib/useMediaQuery.ts`, the icons and the phone-adapting components to `ui.md`.
