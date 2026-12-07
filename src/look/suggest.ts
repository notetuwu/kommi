import type { Mode, Palette } from '../../shared/types'
import { toHex, toHsv } from '../ui/colour-math'
import { contrast } from './contrast'

/* Colours that go together, offered as ideas next to the ones the artist picks. */

const turn = (hue: number, by: number) => (hue + by + 360) % 360

/**
 * Accent colours that go with a page: the opposite on the colour wheel, its two neighbours, a third
 * of the way round, and one close by. A page that is nearly grey has no hue to go by, so the accent's is used.
 */
export function accentIdeas(palette: Palette, accent: string, mode: Mode): string[] {
  const page = toHsv(palette.background)
  const hue = page.s > 0.06 ? page.h : turn(toHsv(accent).h, 180)
  const [s, v] = mode === 'dark' ? [0.5, 0.92] : [0.62, 0.66]
  const ideas = [180, 150, 210, 120, 30].map((by) => toHex({ h: turn(hue, by), s, v }))

  return [...new Set(ideas)]
}

/** Page, panels and text in the accent's own hue, so the whole mode looks of a piece. */
export function paletteFrom(accent: string, mode: Mode): Pick<Palette, 'background' | 'surface' | 'ink'> {
  const { h, s } = toHsv(accent)
  // A grey accent gives grey pages; anything else tints them a little.
  const tint = Math.min(1, s * 2)

  return mode === 'dark'
    ? {
        background: toHex({ h, s: 0.28 * tint, v: 0.11 }),
        surface: toHex({ h, s: 0.24 * tint, v: 0.17 }),
        ink: toHex({ h, s: 0.05 * tint, v: 0.96 }),
      }
    : {
        background: toHex({ h, s: 0.07 * tint, v: 0.98 }),
        surface: toHex({ h, s: 0.01 * tint, v: 1 }),
        ink: toHex({ h, s: 0.4 * tint, v: 0.2 }),
      }
}

/** A text colour that reads well on both the page and the panels, tinted with the page's hue where that works. */
export function readableText(palette: Palette): string {
  const { h } = toHsv(palette.background)
  const worst = (colour: string) => Math.min(contrast(colour, palette.surface), contrast(colour, palette.background))
  const ideas = [toHex({ h, s: 0.4, v: 0.2 }), toHex({ h, s: 0.05, v: 0.96 }), '#000000', '#ffffff']

  return ideas.find((colour) => worst(colour) >= 7) ?? ideas.reduce((a, b) => (worst(b) > worst(a) ? b : a))
}
