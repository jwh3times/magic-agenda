### Docs

- `SECURITY.md` now says which scripts the Content Security Policy allows: our own origin, Cloudflare
  Web Analytics and Cloudflare Turnstile. It used to name only our own origin. The policy itself is
  unchanged (#851).
- The doc map in `docs/agents/docs.md` names `public/_headers`, so a change to that file now leads to
  both `SECURITY.md` and `docs/agents/pwa-offline.md` (#851).
