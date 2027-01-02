import { defineConfig } from 'cf/config'

// The app as an assets-only Cloudflare Worker (#858). `cf` reads this file. Workers Builds runs the
// `workers-builds:*` scripts in package.json, which build the app and upload `dist/`, and the
// `Build` check dry-runs the deploy on every pull request. This Worker serves magicagenda.app;
// Cloudflare Pages still builds `main` as the fallback until #870 deletes it.
//
// Response headers are not set here: the Worker reads `_headers` from `dist/`, as Pages does.
//
// Never add an account id or the account's workers.dev subdomain: this repository is public, and
// Workers Builds knows both.
export default defineConfig({
  worker: {
    name: 'magic-agenda',
    // No code of ours runs in this Worker, so the date changes nothing the app does. The dry run
    // accepts a date in the future, but `npm run worker:serve` and Cloudflare refuse one.
    compatibilityDate: '2026-12-17',
    // A path that matches no file gets the app with a 200, so a hard load of /settings works.
    assets: { notFoundHandling: 'single-page-application' },
    // The address used to check the Worker before the domain moved. Turning it off is step 6 of
    // docs/runbooks/worker-cutover.md.
    workersDev: true,
    // Production is the apex; `www` is redirected to it by a zone rule and is never listed here
    // (docs/runbooks/canonical-host.md). Previews are served at
    // <preview-name>.preview.magicagenda.app and nowhere else. Cloudflare creates the DNS records and
    // certificates when a production deploy applies this, and a deploy from CI replaces a DNS record
    // already on the hostname without asking. Change it here, not in the dashboard: a deploy from CI
    // refuses to undo a dashboard change.
    domains: [
      'magicagenda.app',
      { hostname: 'preview.magicagenda.app', production: false, previews: true },
    ],
    // Never on workers.dev, whose names belong to the account rather than to the app. Left out, this
    // would follow `workersDev` and turn them on.
    previewUrls: false,
  },
})
