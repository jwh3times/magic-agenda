### Docs

- `public/_headers` and `docs/agents/pwa-offline.md` no longer say to copy the hash of any blocked
  inline script into the Content Security Policy. The script blocked in production is Cloudflare's
  JavaScript-detections loader, whose hash changes on every response, so a copied one never matches.
  Both now say how to recognize it and that it stays blocked on purpose, and describe the Web
  Analytics script as Cloudflare serves it today. The policy itself is unchanged (#850).
