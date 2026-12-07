import type { Mode, Palette } from '../../shared/types'

/* The colours an artist does not pick are worked out here, so that text stays readable whatever was picked. */

const parts = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))

/** `share` of the first colour (0 to 1), the rest of the second. */
export function mix(first: string, second: string, share: number): string {
  const [a, b] = [parts(first), parts(second)]
  return `#${a
    .map((value, i) =>
      Math.round(value * share + b[i] * (1 - share))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

function luminance(hex: string): number {
  const [r, g, b] = parts(hex).map((value) => {
    const v = value / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** How well two colours can be told apart, from 1 (the same) to 21 (black on white). Text wants 4.5. */
export function contrast(first: string, second: string): number {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (light + 0.05) / (dark + 0.05)
}

/** Enough for text to be read comfortably. */
export const READABLE = 4.5

/**
 * The colour for links and picked items: the accent, moved towards the text colour only as far as it
 * takes to be readable on the panels and on the page. A pale accent on a pale page no longer vanishes.
 */
export function linkColour(accent: string, palette: Palette, mode: Mode): string {
  const worst = (colour: string) => Math.min(contrast(colour, palette.surface), contrast(colour, palette.background))
  let best = accent
  // The share of accent the style sheets used before: a little of the text colour is always mixed in.
  for (let share = mode === 'dark' ? 0.55 : 0.78; share >= 0; share -= 0.06) {
    const colour = mix(accent, palette.ink, share)
    if (worst(colour) >= READABLE) return colour
    if (worst(colour) > worst(best)) best = colour
  }

  return worst(palette.ink) > worst(best) ? palette.ink : best
}

/**
 * The colour for hints and other quiet text: the text colour thinned with the panel colour, but never so
 * far that it gets hard to read. On panels of a middle tone it stays closer to the text colour.
 */
export function quietColour(palette: Palette): string {
  for (let share = 0.64; share < 1; share += 0.06) {
    const colour = mix(palette.ink, palette.surface, share)
    if (contrast(colour, palette.surface) >= READABLE) return colour
  }

  return palette.ink
}

/** What a palette comes to once the colours left to be worked out are filled in. */
export function shades(palette: Palette, accent: string, mode: Mode) {
  return {
    link: palette.link || linkColour(accent, palette, mode),
    muted: palette.muted || quietColour(palette),
    line: palette.line || mix(palette.ink, palette.surface, 0.14),
    glow: palette.glow || accent,
  }
}

/** What is hard to see with these colours, in words for the artist. Empty when all is well. */
export function colourWarnings(palette: Palette, accent: string, mode: Mode): string[] {
  const { link, muted } = shades(palette, accent, mode)
  const warnings: string[] = []
  // A mode is named after its backgrounds: page and panels in a middle tone leave no room for text either way.
  const tone = luminance(palette.surface)
  if (mode === 'light' && tone < 0.4)
    warnings.push('The panels are dark for light mode. Light panels with dark text are easier to read.')

  if (mode === 'dark' && tone > 0.25)
    warnings.push('The panels are light for dark mode. Dark panels with light text are easier to read.')

  if (contrast(palette.ink, palette.surface) < READABLE) warnings.push('The text is hard to read on the panels.')
  if (contrast(palette.ink, palette.background) < READABLE) warnings.push('The text is hard to read on the page.')
  if (contrast(link, palette.surface) < 3) warnings.push('Links and highlights are hard to read on the panels.')
  if (contrast(muted, palette.surface) < 3) warnings.push('The quiet text is hard to read on the panels.')
  if (contrast(accent, palette.surface) < 1.25) warnings.push('Buttons in the accent colour barely show on the panels.')

  return warnings
}
