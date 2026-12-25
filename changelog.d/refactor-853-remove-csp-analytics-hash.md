### Changed

- The Content Security Policy no longer allows any inline script. Its `script-src` carried a hash for
  an inline Web Analytics loader that Cloudflare no longer serves, so the hash is gone. Web Analytics
  still loads from its own host, and the notes in `public/_headers` and `docs/agents/pwa-offline.md`
  say what to do if the inline loader comes back (#853).

### Internal

- A test in `scripts/csp-headers.test.ts` pins `script-src` to our own origin, Web Analytics and
  Turnstile, so adding a hash or `'unsafe-inline'`, or dropping a host, fails `npm test` (#853).
