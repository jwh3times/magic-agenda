### Internal

- **The deployed-preview checks ignore Cloudflare Web Analytics failures by address, not by
  wording (#794).** Cloudflare now adds its analytics beacon to every preview deployment, and on a
  preview the beacon's report is refused. The checks meant to ignore that, but only recognized it
  when the error's text named the analytics host. Chrome's `Failed to load resource` error names it
  only in the error's location, and one check counted every failed request, so four of the nine
  failed the required `E2E` check on every pull request. A shared helper,
  `scripts/cloudflare-analytics.ts`, now decides by the URL's host (`cloudflareinsights.com` and
  its subdomains) from the error's location, any URL in its text, or the failed request. An address
  that only mentions that host in its path or query is still reported.
