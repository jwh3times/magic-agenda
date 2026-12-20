### Added

- **Appearance: System, Light or Dark on the pages outside a Board (#803).** The landing page,
  sign-in, password reset, email confirmation, invitations, unsubscribe, the Privacy and Terms
  pages and the two-factor prompt now have an Appearance control in the top-right corner (in the
  header on the landing page). **System**, the default, follows your device's light or dark
  setting and keeps following it if the setting changes. **Light** is warm white with ink text and
  the ink logo; **Dark** is the navy these pages always had. The choice is kept on this device
  only, never in your Account; if the browser blocks storage, the pages follow the device, and a
  choice still holds until you leave. The page is drawn in the right Appearance from the first
  frame, so a remembered choice never flashes the other way.

### Changed

- **Secondary text on the pages outside a Board is a measured muted colour** rather than the main
  text faded, so every hint, caption and subtitle meets contrast in both Appearances. In Dark the
  difference is slight.
- **The security check on sign-in follows the Appearance**, and redraws when you change it.
- **The loading spinner follows the Appearance**, including the one shown while a Board, Settings or
  Admin loads, since that appears before your Account's Theme has loaded. Boards, Settings and Admin
  themselves still follow your Theme and ignore the Appearance.
- **The page shown without JavaScript, and the page before the app draws, follow the device's light
  or dark setting.**

### Internal

- `public/appearance.js`, a blocking same-origin script loaded right after the auth bootstrap,
  stores and resolves the Appearance and marks the document root before first paint; the app reads
  it through `useAppearance`. The CSP is unchanged. Offline the service worker does not serve it,
  so the pages follow the device and the control is disabled.
- The public-page palette gains Light, `mutedText`, the page's `color-scheme` and its lockup.
  `publicPalette.test.ts` now also rejects fixed-opacity faded text and holds `src/index.css`'s
  fills to the palettes, which Vitest now lets through for that one stylesheet.
- The kit has no monitor, sun or moon icon, so the three are drawn here, on its grid.
- E2E: the existing signed-out canaries are pinned to a dark device, with Light visual canaries of
  the landing and login pages and Light a11y scans of both beside them.
