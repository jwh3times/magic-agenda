# Magic Agenda • Adaptive edition

Start with Magic-Agenda-Overview.png. Extract the full kit and open system/preview.html in a modern browser. Switch between Cork, Neon-Brutalist and Aurora-Glass. Try moving a task, undoing a move and adding a note. The preview uses sample data in memory. No account or network connection is required.

## Where the identity belongs

- Public pages and print use the ink lockup on warm white. The multicolor lockup has white lettering for use on ink. The three-note symbol uses rose #FF8DAA, lilac #BDA5FF and yellow #FFE471 on #191922. Reserve this combination for brand surfaces.
- In a board, inherit the foreground from the toolbar. For static exports use the cork, brutal or glass lockup. The note stack carries recognition between themes. The letters and spark have identical geometry.
- The editable SVGs contain outlined logos. Install the included fonts to edit live campaign text. Portrait, square, GitHub social preview and Open Graph files are under campaign. The AI-generated artwork is illustrative. The three board studies are design concepts, not screenshots.
- The theme values in system/themes.json and system/themes.css are a reference snapshot of scalar values and paper colors from src/theme/themeConf.ts and src/theme/constants.ts. The sample simplifies textures, responsive layout and controls. Keep the project’s ThemeProvider authoritative. Avoid adding a second theme store.

## Integration with jwh3times/magic-agenda

1. Copy react/MagicAgendaLogo.tsx to src/components. In Toolbar.tsx remove the logoDark import after replacing both images. Render <MagicAgendaLogo compact height={30} /> for mobile and <MagicAgendaLogo height={40} /> on desktop. Keep the heading and existing responsive logic. The component inherits currentColor, so ensure the parent uses conf.toolbarFg. Remove the old image crop. Use decorative only when nearby text already names the product.
2. Merge the public directory, preserving unrelated files. index.html already references favicon.svg, apple-touch-icon.png and og.png. vite.config.ts already declares icon-192.png, icon-512.png and icon-maskable-512.png. Leave the manifest and theme settings intact. The ICO and 192 maskable image are extras. Keep the same installed icon across themes.
3. The 16 UI SVGs use currentColor when inlined. Pair buttons with accessible labels. Keep the existing 34 px toolbar controls, board-specific focus rings, drag alternative and Undo window. Preserve all saved note keys and board labels.
4. Test the header at 320, 360 and 768 px and desktop width, with long board names, zoom and keyboard focus. Check all three themes on the landing preview and in Calendar, Week, Agenda and Kanban. Refresh cached assets when testing PWA installation. Verify the social image using a staging URL.
5. No changes have been made to the repository. Run the project's build and tests after integration.

## Fonts

Caveat, Libre Franklin, Space Grotesk, Archivo Black and Manrope are packaged with individual OFL notices. The wordmark uses outlined, tightly spaced Space Grotesk Bold. The offline sample uses a subset of available weights. Keep the project’s existing font requests when integrating.
