### Internal

- The app can now be built and deployed as a Cloudflare Worker, the first step of moving it from
  Cloudflare Pages. `cloudflare.config.ts` describes the Worker, and the `Build` check dry-runs its
  deploy on every pull request, forks included, with no Cloudflare credentials. Pages still serves
  magicagenda.app, and nothing deploys the Worker yet (#863).
- `npm run workers-builds:deploy` and `npm run workers-builds:preview` are the commands Cloudflare's
  Workers Builds will run. Each one type-checks and builds the app before it uploads, and the agent
  guard denies them, and a bare `cf deploy`, on a workstation (#863).
- `npm run worker:serve` serves the build locally as the Worker, with the headers and routing
  Cloudflare applies, so the deployed-preview tests can run before a push (#863).
- The version in the Settings footer resolves on Workers Builds as it does on Pages. A host that does
  not name the branch it builds gets the commit alone (#863).
- `public/_redirects` is gone. Its one rule sent every unknown path to the app, which Pages already
  does for a site with no `404.html`, and which the Worker has its own setting for (#863).
