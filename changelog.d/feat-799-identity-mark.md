### Changed

- **The new "Three notes, one spark" mark is everywhere the product names itself (#799).** The
  board toolbar's logo takes the toolbar's own colour in each Theme: cream on Cork, white on
  Neon-Brutalist and pale blue on Aurora-Glass. Desktop shows the full lockup; phones show the
  mark alone, whole, where the old logo was cropped to its tile. The sign-in, password reset,
  email confirmation, invitation, unsubscribe, two-factor and legal pages show the multicolour
  lockup, and the landing header's mark is hidden from screen readers, since the name beside it is
  already text.
- **New favicon, app icons and social image (#799).** The browser tab, the installed app's icons
  (including the maskable icon), the apple-touch icon and the link-preview image are the new dark
  tile with rose, lilac and yellow notes. File names are unchanged, so an installed app picks up
  its new icon when the browser next refreshes the manifest; on iOS that takes a reinstall. Browsers
  without SVG favicons get an ICO fallback. The auth emails show the new icon too, since they load
  the apple-touch icon from the site.

### Internal

- **The brand kit is committed under `design/brand-kit/` (#799):** the SVG masters, PNG exports,
  brand guide, campaign art, fonts with their licence notices, a preview page and a theme
  snapshot, plus a 120 × 120 mark for the Google consent screen. One `MagicAgendaLogo` component
  draws every logo inline, so the old logo image and `scripts/gen-icons.mjs` are gone; the public
  icons are byte copies of the kit's. The social image no longer goes into the service worker's
  install download (it is about 760 KB and only link-preview crawlers read it), and a test pins
  that the worker never serves the public icons from its cache. The deployed-preview checks now
  confirm every icon the page and the manifest name is served as an image.

### Docs

- `CONTEXT.md` defines Theme, View, Kanban and Appearance, the vocabulary spec #798 adopts.
