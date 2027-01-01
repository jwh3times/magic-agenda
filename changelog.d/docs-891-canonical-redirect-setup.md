### Docs

- Correct the canonical-host and Worker cutover runbooks to match the live Cloudflare redirects: the zone rule `Redirect from WWW to root` handles `www`, and the Bulk Redirect list `magic_agenda` handles only `magic-agenda.pages.dev`. Each has its own setup and rollback steps, and the `www` rollback now restores the DNS record before it turns the rule off. `docs/cloudflare/production-redirects.json` keeps only the `pages.dev` item, and `AGENTS.md`, `README.md` and the docs index describe both redirects (#891)
