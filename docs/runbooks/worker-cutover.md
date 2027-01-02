# Runbook: move `magicagenda.app` from Pages to the Worker

Move production traffic for `https://magicagenda.app` from the Cloudflare Pages project
(`magic-agenda`) to the assets-only Cloudflare Worker (`magic-agenda`, configured in
[`cloudflare.config.ts`](../../cloudflare.config.ts)), with a rollback path for every step.

- **Scope:** apex cutover (`magicagenda.app`), `www` DNS decoupling, and disabling the Worker's
  `workers.dev` address (#868, part of #858).
- **Out of scope here:** removing `pages.dev` from Supabase / Turnstile / Bulk Redirects (#869)
  and deleting the Pages project (#870). Pages stays intact for two weeks after cutover as a
  fallback (#858).
- **Prerequisites:**
  - The Worker is already deploying from `main` via Workers Builds and passing `E2E` on previews
    (#863, #864, #866).
  - Run the local upgrade rehearsal first and confirm it passes:

    ```bash
    npm run test:worker-upgrade
    ```

    This serves one local origin (`http://127.0.0.1:41301`) first in Cloudflare Pages mode (`308`
    on `/index.html -> /`, `public/_headers`, `200` SPA fallback) and then switches the same origin
    in-place to the local Miniflare Worker built by `npm run worker:check`, verifying that the new
    service worker takes over, origin-scoped sign-in and offline snapshots survive, offline open
    works before and after, and an open tab survives a missing lazy chunk (#861).

> **Doc-verification note:** Each Cloudflare step below was checked against current Cloudflare
> documentation (`developers.cloudflare.com`). Two details are marked **unconfirmed** because
> Cloudflare's docs do not state them explicitly for `cf` / Workers Static Assets and must be
> verified during the live rehearsal or cutover: (1) whether Web Analytics auto-injection
> double-fires or stops during the temporary route and after removing the Pages custom domain, and
> (2) exact dashboard label wording where Cloudflare updates its UI.

---

## 1. Record current state for rollback

Before changing anything in Cloudflare, capture the current DNS records and Pages settings. Keep
only names and shapes in public docs; store any private values (account IDs, tokens, or
account-specific subdomains) in 1Password or the private companion, never in this repository.

1. **DNS records** — Cloudflare Dashboard → **magicagenda.app** → **DNS → Records**. Record the
   exact Type, Name, Target/Content, Proxy status, and TTL for:
   - `magicagenda.app` (expected: proxied `CNAME` to the Pages project host)
   - `www` (expected: proxied `CNAME` to the Pages project host, or existing proxied record)
   - `preview` / `*.preview` (confirm the Worker preview wildcard managed by `cloudflare.config.ts`)
2. **Pages project settings** — Cloudflare Dashboard → **Workers & Pages → `magic-agenda` (Pages)**:
   - **Custom domains:** list every attached hostname (`magicagenda.app`, and `www.magicagenda.app`
     if attached).
   - **Settings → Builds & deployments:** production branch (`main`), build command (`npm run build`),
     output directory (`dist`), root directory, and Node version.
   - **Settings → Variables and Secrets:** confirm the names of the four build-time `VITE_*`
     variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_TURNSTILE_SITE_KEY`,
     `VITE_VAPID_PUBLIC_KEY`) match what is already set in Workers Builds.
3. **Web Analytics** — Cloudflare Dashboard → **Analytics & Logs → Web Analytics**. Note which
   site entry currently tracks `magicagenda.app` (whether it is tied to the Pages project or to the
   zone) and its Automatic Setup setting.

_No rollback needed for step 1 (read-only)._

---

## 2. Rehearse on live traffic with a temporary Worker route

Cloudflare's _Migrate from Pages to Workers_ guide supports testing live traffic on the Worker
before touching DNS by adding a temporary Worker Route matching the custom domain while the Pages
custom domain stays in place.

1. Open Cloudflare Dashboard → **Workers & Pages → `magic-agenda` (Worker) → Settings → Domains &
   Routes**.
2. Select **Add → Route**:
   - **Route:** `magicagenda.app/*`
   - **Zone:** `magicagenda.app`
   - **Failure mode:** Fail closed (default)
3. Confirm live requests to `https://magicagenda.app/` and `https://magicagenda.app/settings`
   return `200` with the expected `Content-Security-Policy` header and render the app:

   ```bash
   curl -sSI https://magicagenda.app/
   curl -sSI https://magicagenda.app/settings
   ```

   Run `curl` from your workstation, not from a GitHub Actions runner: Bot Fight Mode is enabled
   for the `magicagenda.app` zone and challenges automated Node/CLI requests from CI runners (#866).

**Rollback for step 2:** In **Workers & Pages → `magic-agenda` (Worker) → Settings → Domains &
Routes**, delete the `magicagenda.app/*` route. Traffic immediately returns to Pages with no DNS
change.

---

## 3. Test installed-app upgrade, open tabs, and Web Analytics while the route is active

With the temporary `magicagenda.app/*` route active, verify the three live behaviors in a real
browser on a machine or device that already visited or installed `https://magicagenda.app` from
Pages.

### 3a. Installed-app upgrade and offline read

1. Before adding the route (or on a device that has not visited since step 2), confirm the
   installed app is signed in, shows your Boards, and opens while offline (DevTools → **Network →
   Offline** or airplane mode).
2. Return online and reload `https://magicagenda.app` while the temporary route is active.
3. Confirm the app loads cleanly, your sign-in session and local data are intact, and (if the
   Worker build differs from the last Pages build) the _"A new version of Magic Agenda is
   available."_ toast appears and clicking **Refresh** activates the new service worker.
4. Check DevTools → **Application → Service Workers** (active worker running, no errors) and
   **Application → Cache Storage** (`ma-precache-v1` present, no `*.supabase.co` entries).
5. Go offline again and reload `https://magicagenda.app` (and a nested route such as `/settings`):
   confirm the app still opens from the service worker with your cached Board data.

### 3b. Open tabs across the switch (#861)

1. Leave a signed-in tab open on `https://magicagenda.app` from before the switch (or before a
   deploy while on the Worker).
2. Navigate to `/settings`, `/privacy`, and back to `/`:
   - If the asset hashes match, every page opens directly.
   - If a lazy page's old chunk hash was replaced, `lazyPage()` probes `HEAD /`, reloads the tab
     once automatically, and opens the page without a blank screen (or shows _"This page didn’t
     load"_ with a **Reload** button if a lazy page was already opened in that tab).

### 3c. Web Analytics (confirm reported once, not twice or never)

> **Unconfirmed until observed live:** Cloudflare's docs describe automatic JS beacon injection
> (`https://static.cloudflareinsights.com/beacon.min.js`) for both Pages and proxied zones, but do
> not guarantee whether a Pages-attached Web Analytics site continues injecting, double-injects, or
> stops when a Worker route or Worker Custom Domain serves the apex.

While the temporary route is active, open a fresh private window (with no ad blocker) to
`https://magicagenda.app/`, open DevTools → **Network** and **Elements**, and check:

1. **DOM (`Elements`):** search for `beacon.min.js`. There must be **exactly one**
   `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" ...>` tag (not zero,
   not two).
2. **Network:** filter for `cloudflareinsights.com`. Confirm `beacon.min.js` returns `200` once
   and the beacon POST to `cloudflareinsights.com/cdn-cgi/rum` fires **once** per page load with
   no CSP violation in the Console (remember: a single CSP violation for `challenge-platform` is
   expected and deliberate — see `public/_headers`).
3. **Dashboard:** in Cloudflare Dashboard → **Analytics & Logs → Web Analytics**, confirm the
   visit registers under `magicagenda.app` (allow a few minutes for aggregation).
4. **If zero or two beacons appear:** open **Analytics & Logs → Web Analytics → Manage site** for
   `magicagenda.app` and ensure exactly one site configuration has **Automatic Setup** enabled for
   the `magicagenda.app` hostname (disable any duplicate Pages-only entry if two fire, or enable
   zone-level Automatic Setup if zero fire).

**Rollback for step 3:** If any check fails, delete the temporary `magicagenda.app/*` route (step 2
rollback) and investigate before moving DNS.

---

## 4. Move the apex (`magicagenda.app`) to the Worker

**Where the domain is configured:** `cloudflare.config.ts` is the source of truth. In CI, `cf
deploy` reconciles the Worker against `cloudflare.config.ts` and refuses a deploy that would undo a
dashboard-only domain change — so the repository and the dashboard must agree.

**What visitors see during the switch:** the dashboard does not allow a Worker Custom Domain to bind
to a hostname that still has an active Pages `CNAME` record. Deleting the Pages `CNAME` and binding
the Worker Custom Domain creates a brief gap (typically seconds to a minute) where new requests to
`magicagenda.app` may receive a DNS or TLS error until the Worker's DNS record and edge certificate
activate. Visitors with an installed PWA open their cached offline shell during the gap.

> **Merging the step 4.2 PR is the switch, even if the Pages `CNAME` is still there.** When `cf`
> 1.4.0 runs without a terminal, as in Workers Builds, it asks Cloudflare to replace a DNS record
> already on the hostname, with no prompt. This was read in its source, not tried here. So never merge
> that PR early, and still remove the Pages `CNAME` and custom domain first as below, so that Pages and
> the Worker never both claim the hostname.

1. **Remove the temporary route from step 2.** In **Workers & Pages → `magic-agenda` (Worker) →
   Settings → Domains & Routes**, delete `magicagenda.app/*`. (Cloudflare's migration docs require
   removing the temporary route before adding the Custom Domain.)
2. **Prepare the repository PR** (do not merge yet):
   - In `cloudflare.config.ts`, add `'magicagenda.app'` to `worker.domains` alongside the preview
     domain:

     ```ts
     domains: [
       'magicagenda.app',
       { hostname: 'preview.magicagenda.app', production: false, previews: true },
     ],
     ```

   - Wait for all required PR checks to go green on the PR so it is ready to merge immediately.
3. **Remove the apex from Pages:**
   - In Cloudflare Dashboard → **DNS → Records**, delete the Pages `CNAME` record for
     `magicagenda.app`.
   - In **Workers & Pages → `magic-agenda` (Pages) → Custom domains**, remove `magicagenda.app`.
4. **Bind the apex to the Worker** (choose one of two equivalent paths):
   - **Repository-first (cleanest):** merge the PR from step 4.2 immediately. Workers Builds runs
     `npm run workers-builds:deploy`, which binds `magicagenda.app` as a Custom Domain on the
     Worker and provisions its DNS record and certificate.
   - **Dashboard-first (shortest DNS gap):** immediately add `magicagenda.app` under **Workers &
     Pages → `magic-agenda` (Worker) → Settings → Domains & Routes → Add → Custom domain**, wait
     for status **Active**, and then immediately merge the PR from step 4.2 before any other commit
     lands on `main` so `cloudflare.config.ts` matches the dashboard.
5. **Confirm:** in **Workers & Pages → `magic-agenda` (Worker) → Settings → Domains & Routes**,
   `magicagenda.app` shows **Active**, and `https://magicagenda.app/` returns `200` with the
   expected CSP and build version in Settings.

**Rollback for step 4:**

1. Revert the PR that added `'magicagenda.app'` to `cloudflare.config.ts` (or remove
   `magicagenda.app` from **Workers & Pages → `magic-agenda` (Worker) → Settings → Domains &
   Routes** immediately, then merge the revert PR so the next Workers Builds deploy does not re-add
   it).
2. In **Workers & Pages → `magic-agenda` (Pages) → Custom domains**, add `magicagenda.app` back
   (and restore the `CNAME` record from step 1 if Cloudflare does not recreate it automatically).
3. Wait for the Pages custom domain to show **Active** and verify `https://magicagenda.app/`.

---

## 5. Give `www` its own proxied DNS record

`www.magicagenda.app` redirects to `https://magicagenda.app` through the `magicagenda.app` zone's
redirect rule `Redirect from WWW to root` ([canonical-host runbook](canonical-host.md)). That rule
only fires when DNS for `www` is **Proxied** (orange cloud). The current `www` `CNAME` points at the
Pages project, which will be deleted in #870.

1. Open Cloudflare Dashboard → **magicagenda.app → DNS → Records**.
2. If `www.magicagenda.app` is listed under **Workers & Pages → `magic-agenda` (Pages) → Custom
   domains**, remove it there first.
3. Replace the `www` record with a proxied placeholder record (per Cloudflare's Workers
   Custom Domains documentation, Cloudflare intercepts the request and applies the redirect rule, so
   it never reaches the placeholder address):
   - **Type:** `AAAA`
   - **Name:** `www`
   - **IPv6 address:** `100::` (or `A` record with `192.0.2.1`)
   - **Proxy status:** **Proxied** (orange cloud)
   - **TTL:** Auto
4. Verify immediately from your workstation:

   ```bash
   curl -sSI "https://www.magicagenda.app/settings?from=cutover-check"
   ```

   Expect `301` with `location: https://magicagenda.app/settings?from=cutover-check`.

**Rollback for step 5:** Delete the placeholder `AAAA` / `A` record for `www` and restore the
original `www` DNS record recorded in step 1 (and re-attach it to Pages if it was listed under
Pages Custom domains).

---

## 6. Turn off the Worker's production `workers.dev` address

Once `magicagenda.app` is live and verified on the Worker, disable the account-scoped `workers.dev`
production address so production is reachable only at `https://magicagenda.app`.

1. In `cloudflare.config.ts`, change `workersDev: true` to `workersDev: false` (keep
   `previewUrls: false` so preview URLs remain only on `*.preview.magicagenda.app`).
2. Open a PR, wait for checks to pass, and merge to `main`.
3. Confirm the post-merge `Workers Builds: magic-agenda` check succeeds.
4. Confirm in Cloudflare Dashboard → **Workers & Pages → `magic-agenda` (Worker) → Settings →
   Domains & Routes** that the `workers.dev` route is **Disabled** (and requesting the old
   `workers.dev` URL no longer serves the app).

**Rollback for step 6:** Revert `workersDev: false` back to `workersDev: true` in
`cloudflare.config.ts` and merge (or temporarily re-enable `workers.dev` in **Worker → Settings →
Domains & Routes** while the revert PR merges).

---

## 7. Final verification checklist

Run every check below from your workstation after steps 4–6 are complete:

1. **Canonical host & Worker preview** (grab an active Worker preview URL `<8-char-id>.preview.magicagenda.app` from an open PR's `Workers Builds: magic-agenda` check, since Cloudflare deletes a branch's previews after merge):

   ```bash
   node scripts/check-canonical-hosts.mjs https://<8-char-id>.preview.magicagenda.app
   ```

   Expect `Passed 20 live canonical-host checks (paths, auth queries, apex, preview).`

2. **Apex headers & SPA routing:**

   ```bash
   curl -sSI https://magicagenda.app/
   curl -sSI https://magicagenda.app/settings
   ```

   Confirm both return `200`, include `Content-Security-Policy` and `Strict-Transport-Security`,
   and do **not** include `X-Robots-Tag: noindex`.

3. **App version & sign-in:** open `https://magicagenda.app`, sign in (Google and password), open
   **Settings**, and confirm the footer shows `v<x.y.z> · <sha>` matching the latest `main` release
   tag (not `Build <sha>`).
4. **Installed app & offline read:** confirm an installed PWA upgrades cleanly, keeps local data,
   and opens offline (same checks as step 3a).
5. **Web Analytics:** repeat the step 3c check after the Pages custom domain is gone — confirm
   `beacon.min.js` loads once, `/cdn-cgi/rum` fires once, and visits appear in **Analytics & Logs →
   Web Analytics**.
6. **Fallback window:** leave the `magic-agenda` Pages project, the `pages.dev` Bulk Redirect, and
   the `pages.dev` entries in Supabase and Turnstile untouched for two weeks (#858). Do not run
   #869 or #870 until that window closes cleanly.

---

## References

- [Cloudflare: Migrate from Pages to Workers](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)
- [Cloudflare: Custom Domains for Workers](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- [Cloudflare: Redirect from WWW to root](https://developers.cloudflare.com/rules/url-forwarding/examples/redirect-www-to-root/)
- [Cloudflare: Bulk Redirects](https://developers.cloudflare.com/rules/url-forwarding/bulk-redirects/)
- [Cloudflare: Web Analytics](https://developers.cloudflare.com/web-analytics/)
- [Canonical production host runbook](canonical-host.md)
- [Service worker rollback runbook](service-worker-rollback.md)
