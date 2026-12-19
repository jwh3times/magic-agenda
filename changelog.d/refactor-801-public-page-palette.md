### Internal

- The pages outside a Board (the landing page, sign-in and the other auth pages, the invitation,
  unsubscribe and two-factor screens, and the legal pages) take every colour from one public-page
  palette, `src/theme/publicPalette.ts`, instead of writing their own. Only a Dark palette exists,
  holding today's colours exactly, so nothing looks different; it is the groundwork for a Light
  Appearance. `publicPalette.test.ts` fails on a colour written straight into any of those pages and
  holds the palette's text to WCAG AA contrast.
