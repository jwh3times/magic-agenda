### Changed

- Let sign-in return to Cloudflare Worker previews: the Supabase redirect allow-list gains `https://*.preview.magicagenda.app/**`, so Google sign-in, sign-up confirmation and password reset can come back to the preview they started on. It was added only after a test showed that a fork's pull request gets no preview on that domain. Both `pages.dev` entries stay until #869 (#865)
- Tell search engines not to index Worker previews: `public/_headers` sends `X-Robots-Tag: noindex` on `*.preview.magicagenda.app`, which Cloudflare does by itself only on `workers.dev`. Production never sends it (#865)

### Internal

- Fail `npm test` if a production host, or any rule but the one for previews, would send `X-Robots-Tag`. `scripts/robots-header.test.ts` runs `public/_headers` through the simulator `cf` ships, for every host in `cloudflare.config.ts`, and the preview probes check the header on the deployed preview (#865)

### Docs

- Describe Worker previews in `SECURITY.md`: who can publish one, that a fork's pull request gets none, and that the redirect allow-list trusts them. `README.md`, `AGENTS.md` and the agent guides match (#865)
