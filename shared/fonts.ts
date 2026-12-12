/* The lettering: the fonts that come with the site, and the font files an artist uploaded. */

export type FontFormat = 'woff2' | 'woff' | 'ttf' | 'otf'

/** A font file the artist uploaded. */
export interface OwnFont {
  key: string
  /** Its name as the settings show it, taken from the file's name. */
  name: string
  format: FontFormat
}

export const MAX_FONTS = 8
export const MAX_FONT_BYTES = 10 * 1024 * 1024

const SANS = "system-ui, -apple-system, 'Segoe UI', sans-serif"
const SERIF = "Georgia, 'Times New Roman', serif"

/** The fonts that come with the site: the id the settings store, the name shown, and the CSS family. */
export const FONTS = [
  { id: 'serif', name: 'Fraunces', family: `'Fraunces Variable', ${SERIF}` },
  { id: 'sans', name: 'DM Sans', family: `'DM Sans Variable', ${SANS}` },
  { id: 'rounded', name: 'Fredoka', family: `'Fredoka Variable', ${SANS}` },
  { id: 'playfair', name: 'Playfair Display', family: `'Playfair Display Variable', ${SERIF}` },
  { id: 'cinzel', name: 'Cinzel', family: `'Cinzel Variable', ${SERIF}` },
  { id: 'nunito', name: 'Nunito', family: `'Nunito Variable', ${SANS}` },
  { id: 'quicksand', name: 'Quicksand', family: `'Quicksand Variable', ${SANS}` },
  { id: 'grotesk', name: 'Space Grotesk', family: `'Space Grotesk Variable', ${SANS}` },
  { id: 'caveat', name: 'Caveat', family: `'Caveat Variable', cursive` },
  { id: 'pixel', name: 'Pixelify Sans', family: `'Pixelify Sans Variable', ${SANS}` },
  { id: 'mono', name: 'JetBrains Mono', family: `'JetBrains Mono Variable', ui-monospace, monospace` },
] as const

/** How the settings name an uploaded font, and what it is called in the page's styles. */
export const ownFontId = (key: string) => `own:${key}`
export const ownFontFamily = (key: string) => `own-${key}`
/** The name of an uploaded font's file on the server. */
export const fontFile = (font: OwnFont) => `font-${font.key}.${font.format}`

/** The CSS family behind a font's id. null for a font that is not there (any more). */
export function fontFamily(id: string, own: OwnFont[]): string | null {
  const builtIn = FONTS.find((font) => font.id === id)
  if (builtIn) return builtIn.family

  const uploaded = own.find((font) => ownFontId(font.key) === id)

  return uploaded ? `'${ownFontFamily(uploaded.key)}', ${SANS}` : null
}

/** A font's id as it was sent, or the one in use now when there is no such font. */
export const cleanFont = (value: unknown, own: OwnFont[], current: string) =>
  typeof value === 'string' && fontFamily(value, own) ? value : current

/** A font's name for the settings, from the name of its file: no ending, nothing a style sheet could trip over. */
export const fontName = (file: string) =>
  file
    .replace(/\.[^.]+$/, '')
    .replace(/[^\p{L}\p{N} _-]/gu, ' ')
    .replace(/[\s_]+/g, ' ')
    .trim()
    .slice(0, 40) || 'My font'

/** The uploaded fonts as they were stored, without anything that is not one. */
export function cleanOwnFonts(stored: unknown): OwnFont[] {
  const fonts = Array.isArray(stored) ? stored : []
  const usable = fonts.filter(
    (font): font is OwnFont =>
      !!font &&
      typeof font.key === 'string' &&
      /^[a-f0-9]{16}$/.test(font.key) &&
      typeof font.name === 'string' &&
      ['woff2', 'woff', 'ttf', 'otf'].includes(font.format),
  )

  return usable.slice(0, MAX_FONTS).map(({ key, name, format }) => ({ key, name: fontName(name), format }))
}
