import type { CSSProperties } from 'react'

/**
 * - `mono` fills everything with `currentColor`.
 * - `ink` is the kit's ink lockup, for light surfaces.
 * - `color` is the multicolour lockup: rose, lilac and yellow notes with white letters, for dark
 *   surfaces.
 */
type LogoVariant = 'mono' | 'ink' | 'color'

interface MagicAgendaLogoProps {
  /** The mark alone, without the wordmark. */
  compact?: boolean
  /** Rendered height in pixels; the width follows the artwork's proportions. */
  height?: number
  /** Hidden from assistive technology, for where visible text beside it already names the product. */
  decorative?: boolean
  variant?: LogoVariant
}

const INK = '#191922'
/** The three notes, back to front, and the letters, per variant. */
const FILLS: Record<LogoVariant, { notes: [string, string, string]; letters: string }> = {
  mono: { notes: ['currentColor', 'currentColor', 'currentColor'], letters: 'currentColor' },
  ink: { notes: [INK, INK, INK], letters: INK },
  color: { notes: ['#FF8DAA', '#BDA5FF', '#FFE471'], letters: '#FFFFFF' },
}

// Glyph outlines in font units, each placed at its x offset on a baseline of y = 73, scaled by
// 0.071 and flipped (font units grow upwards). The kit's empty path for the space is dropped.
const A =
  'M224 -14Q171 -14 129.0 4.5Q87 23 62.5 58.5Q38 94 38 145Q38 196 62.5 230.5Q87 265 130.5 282.5Q174 300 230 300H366V328Q366 363 344.0 385.5Q322 408 274 408Q227 408 204.0 386.5Q181 365 174 331L58 370Q70 408 96.5 439.5Q123 471 167.5 490.5Q212 510 276 510Q374 510 431.0 461.0Q488 412 488 319V134Q488 104 516 104H556V0H472Q435 0 411.0 18.0Q387 36 387 66V67H368Q364 55 350.0 35.5Q336 16 306.0 1.0Q276 -14 224 -14ZM246 88Q299 88 332.5 117.5Q366 147 366 196V206H239Q204 206 184.0 191.0Q164 176 164 149Q164 122 185.0 105.0Q206 88 246 88Z'
const G =
  'M46 246V262Q46 340 77.0 395.5Q108 451 159.5 480.5Q211 510 272 510Q340 510 375.0 486.0Q410 462 426 436H444V496H568V-88Q568 -139 538.0 -169.5Q508 -200 458 -200H126V-90H414Q442 -90 442 -60V69H424Q414 53 396.0 36.5Q378 20 348.0 9.0Q318 -2 272 -2Q211 -2 159.5 27.5Q108 57 77.0 112.5Q46 168 46 246ZM308 108Q366 108 405.0 145.0Q444 182 444 249V259Q444 327 405.5 363.5Q367 400 308 400Q250 400 211.0 363.5Q172 327 172 259V249Q172 182 211.0 145.0Q250 108 308 108Z'
const GLYPHS: [number, string][] = [
  [116, 'M66 0V700H311L432 90H450L571 700H816V0H688V603H670L550 0H332L212 603H194V0Z'],
  [174.922, A],
  [212.26, G],
  [
    253.858,
    'M70 0V496H196V0ZM133 554Q99 554 75.5 576.0Q52 598 52 634Q52 670 75.5 692.0Q99 714 133 714Q168 714 191.0 692.0Q214 670 214 634Q214 598 191.0 576.0Q168 554 133 554Z',
  ],
  [
    269.044,
    'M303 -14Q231 -14 172.5 16.0Q114 46 80.0 103.0Q46 160 46 241V255Q46 336 80.0 393.0Q114 450 172.5 480.0Q231 510 303 510Q374 510 425.0 485.0Q476 460 507.5 416.5Q539 373 549 318L427 292Q423 322 409.0 346.0Q395 370 369.5 384.0Q344 398 306 398Q268 398 237.5 381.5Q207 365 189.5 332.5Q172 300 172 253V243Q172 196 189.5 163.5Q207 131 237.5 114.5Q268 98 306 98Q363 98 392.5 127.5Q422 157 430 205L552 176Q539 123 507.5 79.5Q476 36 425.0 11.0Q374 -14 303 -14Z',
  ],
  [321.284, 'M18 0 202 700H432L616 0H480L442 154H192L154 0ZM223 276H411L326 617H308Z'],
  [362.598, G],
  [
    404.196,
    'M296 -14Q222 -14 165.5 17.5Q109 49 77.5 106.5Q46 164 46 242V254Q46 332 77.0 389.5Q108 447 164.0 478.5Q220 510 294 510Q367 510 421.0 477.5Q475 445 505.0 387.5Q535 330 535 254V211H174Q176 160 212.0 128.0Q248 96 300 96Q353 96 378.0 119.0Q403 142 416 170L519 116Q505 90 478.5 59.5Q452 29 408.0 7.5Q364 -14 296 -14ZM175 305H407Q403 348 372.5 374.0Q342 400 293 400Q242 400 212.0 374.0Q182 348 175 305Z',
  ],
  [
    441.463,
    'M70 0V496H194V431H212Q224 457 257.0 480.5Q290 504 357 504Q415 504 458.5 477.5Q502 451 526.0 404.5Q550 358 550 296V0H424V286Q424 342 396.5 370.0Q369 398 318 398Q260 398 228.0 359.5Q196 321 196 252V0Z',
  ],
  [
    481.499,
    'M270 -14Q211 -14 159.5 15.5Q108 45 77.0 102.0Q46 159 46 240V256Q46 337 77.0 394.0Q108 451 159.0 480.5Q210 510 270 510Q315 510 345.5 499.5Q376 489 395.0 473.0Q414 457 424 439H442V700H568V0H444V60H426Q409 32 373.5 9.0Q338 -14 270 -14ZM308 96Q366 96 405.0 133.5Q444 171 444 243V253Q444 325 405.5 362.5Q367 400 308 400Q250 400 211.0 362.5Q172 325 172 253V243Q172 171 211.0 133.5Q250 96 308 96Z',
  ],
  [523.097, A],
]

/**
 * `maxWidth` and `height: auto` let the lockup shrink with a narrow container instead of
 * overflowing it: the auth card's content box is 222 px wide on a 320 px phone. The `height`
 * prop still sets the size wherever there is room, through the SVG's own width and height.
 */
const fluid: CSSProperties = { display: 'block', flexShrink: 0, maxWidth: '100%', height: 'auto' }

/**
 * The "Three notes, one spark" mark and wordmark, drawn inline so it can take the colour of the
 * text around it. The geometry is the kit's (`design/brand-kit/identity/`): the masters there are
 * the source, and these paths are copied from them, letters outlined from Space Grotesk Bold.
 *
 * The default `mono` variant is what the board toolbar uses, so the logo is cream on Cork, white
 * on Neon-Brutalist and pale blue on Aurora-Glass without any Theme knowing about it.
 */
export function MagicAgendaLogo({
  compact = false,
  height = 34,
  decorative = false,
  variant = 'mono',
}: MagicAgendaLogoProps) {
  const width = compact ? 100 : 584
  const {
    notes: [rose, lilac, yellow],
    letters,
  } = FILLS[variant]
  return (
    <svg
      viewBox={`0 0 ${width} 100`}
      width={(height * width) / 100}
      height={height}
      style={fluid}
      focusable="false"
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'Magic Agenda' })}
    >
      <path fill={rose} d="M14 5H67Q75 5 75 13H17Q13 13 13 17V75Q5 75 5 67V14Q5 5 14 5Z" />
      <path fill={lilac} d="M26 18H80Q88 18 88 26H30Q26 26 26 30V88Q18 88 18 80V26Q18 18 26 18Z" />
      <path
        fill={yellow}
        fillRule="evenodd"
        d="M39 31H89Q97 31 97 39V70Q97 97 70 97H39Q31 97 31 89V39Q31 31 39 31Z M63 40Q66 59 87 63Q66 66 63 87Q60 66 39 63Q60 59 63 40Z"
      />
      {!compact && (
        <g fill={letters}>
          {GLYPHS.map(([x, d]) => (
            <path key={x} transform={`translate(${x} 73) scale(0.071 -0.071)`} d={d} />
          ))}
        </g>
      )}
    </svg>
  )
}
