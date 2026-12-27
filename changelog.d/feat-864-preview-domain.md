### Internal

- Each branch's Worker preview is served at `<preview-name>.preview.magicagenda.app`. The domain is set
  in `cloudflare.config.ts` for previews only, so it serves no production traffic, and Cloudflare
  creates its DNS record and certificate on the first deploy that carries it. Pages still serves
  magicagenda.app and its own previews (#864).

### Docs

- The README and the release and merging guides say that a merge now also deploys the Worker the app
  is moving to, and that its build variables are set separately from the ones in Pages (#864).
