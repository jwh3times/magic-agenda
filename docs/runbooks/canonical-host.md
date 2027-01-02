# Canonical production host

Two Cloudflare redirects make `https://magicagenda.app` the single production origin. Each sends its
alias to the apex with HTTP 301, preserving paths and query strings:

| Alias                    | What redirects it                                                                                | Scope                  |
| ------------------------ | ------------------------------------------------------------------------------------------------ | ---------------------- |
| `www.magicagenda.app`    | The redirect rule (Single Redirect) `Redirect from WWW to root`                                  | `magicagenda.app` zone |
| `magic-agenda.pages.dev` | The Bulk Redirect list `magic_agenda`, enabled by the rule `magic_agenda_custom_domain_redirect` | Account                |

Preview hosts such as `<deployment>.magic-agenda.pages.dev` still serve
that deployment directly when `include_subdomains` is false. A visitor previously signed in on an alias may need to sign in again on
the apex: browser sessions and offline snapshots are origin-scoped and are not transferred.
Already-open or offline cached tabs are not remotely cleared by an edge redirect; these rules
apply when a request reaches Cloudflare. A Google sign-in started on an alias before cutover
may need to be restarted on the apex: preserving the callback query cannot move the PKCE verifier
from the original browser origin.

## Configuration

Both redirects are configured in Cloudflare, and no change to this repository deploys them. Both
aliases have redirected since 2026-09-09, when #299 was closed against a passing run of the verifier
below. The setup described here was read from the Cloudflare API on 2027-01-01 (#891).

An operator needs dashboard access, or an API token with the permissions named in each section. The
repository does not provision those permissions.

### `www`: the zone's redirect rule

In the `magicagenda.app` zone, under **Rules → Overview**, the redirect rule
`Redirect from WWW to root` has:

- **Request URL (wildcard pattern):** `https://www.*`
- **Target URL:** `https://${1}`
- **Status code:** 301
- **Preserve query string:** on

The pattern matches only HTTPS. The zone's **Always Use HTTPS** setting sends a plain
`http://www` request to `https://www` first, so keep that setting on. The rule also needs the `www`
DNS record to be **Proxied**. Through the API, the rule is in
the zone's `http_request_dynamic_redirect` ruleset, and editing it needs **Single Redirect Edit** on
the zone.

### `pages.dev`: the account's Bulk Redirect

The list's one item is recorded in
[production-redirects.json](../cloudflare/production-redirects.json). That file leaves out `www`,
which the zone rule above handles. The API needs **Account Filter Lists Edit** and
**Mass URL Redirects Write** for the account.

1. Find or create the account-level redirect list `magic_agenda` (kind `redirect`).
2. Apply the item from the JSON file and wait for the list's bulk operation to complete.
3. Enable that list with the account-level `http_request_redirect` rule
   `magic_agenda_custom_domain_redirect`: `http.request.full_uri in $magic_agenda`, action
   `redirect`, and
   `action_parameters.from_list = {"name":"magic_agenda","key":"http.request.full_uri"}`.
   Preserve any unrelated rules in the entry-point ruleset.

**Keep `include_subdomains` false.** Enabling it on the Pages alias also redirects every preview,
which makes preview tests exercise production instead of the proposed change. Do not add a
`public/_redirects` file for a hostname rule: Cloudflare supports only path-based rules there. The
app needs no rewrite rule of its own, because the Worker serves it for every path that matches no file.

## Verify and roll back

Run against a known successful deployment preview (Worker or Pages):

```bash
node scripts/check-canonical-hosts.mjs https://DEPLOYMENT.preview.magicagenda.app
# or a Pages preview while Pages is still active:
node scripts/check-canonical-hosts.mjs https://DEPLOYMENT.magic-agenda.pages.dev
```

The checker uses HEAD requests and synthetic auth values. It checks both aliases, path/query
preservation, the apex, and the preview. Never substitute real authentication tokens.

To roll back, disable only the rule for the alias that misbehaves. The two are independent, and
disabling one leaves the other working:

- **`www`:**
  1. Since 2027-01-02, `www` points at a placeholder that serves nothing and is not attached to the
     Pages project. Follow the rollback for step 5 of the [cutover runbook](worker-cutover.md) first,
     and wait until `www` shows **Active** under the Pages project's custom domains. Disabling the rule
     before that takes `www` down.
  2. In the `magicagenda.app` zone, under **Rules → Overview**, disable `Redirect from WWW to root`.
     `www` then serves the app from Pages.
  3. Treat this as a short-term measure. `www` is not on the auth redirect allow-list in
     `supabase/config.toml`, so Google sign-in and emailed links started there can't return to it.
- **`magic-agenda.pages.dev`:** on the account's **Bulk redirects** page, disable the rule
  `magic_agenda_custom_domain_redirect`. The alias then serves the Pages deployment directly. Sign-in
  there relies on the alias's entry in that allow-list, so keep the entry until #869 removes it.

Both rollbacks serve the app from the Pages project, so neither works once #870 deletes it.
Previously cached 301s may remain in browsers; verify from a fresh HTTP client.

References: [Redirect from WWW to root](https://developers.cloudflare.com/rules/url-forwarding/examples/redirect-www-to-root/),
[Single Redirects API](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-api/),
[Pages alias redirects](https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/),
[Bulk Redirects API](https://developers.cloudflare.com/rules/url-forwarding/bulk-redirects/create-api/).
