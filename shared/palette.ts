/** Page, panel and text colour of one mode. The shades in between are worked out from these. */
export interface Palette {
  background: string
  surface: string
  ink: string
  /** Text that stands out: links and whatever is picked. '' works it out from the accent, readable on the panels. */
  link: string
  /** Quieter text, such as hints. '' works it out from the text and panel colours. */
  muted: string
  /** Borders and dividers. '' works them out from the text and panel colours. */
  line: string
  /** The wash of colour at the top of the home page. '' uses the accent, with a touch of warm orange beside it. */
  glow: string
}

/** The built-in colours (the same values as in src/styles/base/tokens.css), where custom colours start from. */
const WORKED_OUT = { link: '', muted: '', line: '', glow: '' }

export const STANDARD_LIGHT: Palette = { background: '#faf7f3', surface: '#ffffff', ink: '#1f1a24', ...WORKED_OUT }
export const STANDARD_DARK: Palette = { background: '#151218', surface: '#1e1a23', ink: '#f2edf5', ...WORKED_OUT }

const HEX = /^#[0-9a-fA-F]{6}$/

export const record = (value: unknown) => (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
export const hex = (value: unknown, fallback: string) =>
  typeof value === 'string' && HEX.test(value) ? value.toLowerCase() : fallback
/** A colour that may also be left to be worked out (''). */
export const hexOrNone = (value: unknown, fallback: string) => (value === '' ? '' : hex(value, fallback))

/** Whatever was sent, turned into a valid palette. */
export function cleanPalette(input: unknown, current: Palette): Palette {
  const data = record(input)

  return {
    background: hex(data.background, current.background),
    surface: hex(data.surface, current.surface),
    ink: hex(data.ink, current.ink),
    link: hexOrNone(data.link, current.link),
    muted: hexOrNone(data.muted, current.muted),
    line: hexOrNone(data.line, current.line),
    glow: hexOrNone(data.glow, current.glow),
  }
}
