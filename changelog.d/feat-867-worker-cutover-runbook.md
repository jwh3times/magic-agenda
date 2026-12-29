### Internal

- Extend `scripts/check-canonical-hosts.mjs` to accept Cloudflare Worker preview URLs (`https://<id>.preview.magicagenda.app`) alongside Pages previews while continuing to reject production hosts, bare preview domains, nested subdomains, and non-HTTPS URLs (#867)
- Add `npm run test:worker-upgrade` (`tests/e2e/worker-upgrade.spec.ts`, `playwright.worker-upgrade.config.ts`), a local Playwright rehearsal on `http://127.0.0.1:41301` that switches one origin in-place from Cloudflare Pages mode to the local Miniflare Worker and verifies service-worker takeover, offline Board hydration, storage persistence, and open-tab recovery (#867)

### Docs

- Add the Pages-to-Worker cutover runbook (`docs/runbooks/worker-cutover.md`) covering rollback capture, temporary Worker route rehearsal, installed-app and Web Analytics verification, apex cutover, `www` DNS decoupling, and disabling `workers.dev`, and update the canonical-host, testing, and local-runs guides (#867)
