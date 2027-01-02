### Changed

- Serve `magicagenda.app` from the Cloudflare Worker instead of Cloudflare Pages: `cloudflare.config.ts` now lists the apex as the Worker's production domain, so the `Workers Builds: magic-agenda` check is the production deploy. The Pages project still builds `main` as the fallback until #870 deletes it (#868)

### Docs

- Say where production is hosted, and which check is its deploy, in `README.md`, `AGENTS.md`, `CONTRIBUTING.md`, `SECURITY.md`, the agent guides and the runbooks. The Worker cutover runbook now warns that a deploy from Workers Builds replaces an existing DNS record on the hostname without asking, so merging the change that lists the apex is itself the switch (#868)
