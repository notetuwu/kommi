import { fontFamily, type Look, type OwnFont, ownFontFamily } from '../../shared/look'

export const fontUrl = (key: string) => `/api/public/font/${key}`

const known = new Set<string>()

/** Makes the artist's own fonts known to the page, each once. A font is only downloaded where it is used. */
export function registerFonts(fonts: OwnFont[]) {
  for (const font of fonts) {
    if (known.has(font.key)) continue

    known.add(font.key)
    document.fonts.add(new FontFace(ownFontFamily(font.key), `url("${fontUrl(font.key)}")`, { display: 'swap' }))
  }
}

/** The fonts of headings and of text as the style sheet wants them. null leaves the built-in font in place. */
export function lettering(look: Pick<Look, 'headings' | 'text' | 'fonts'>) {
  registerFonts(look.fonts)

  return {
    display: look.headings === 'serif' ? null : fontFamily(look.headings, look.fonts),
    font: look.text === 'sans' ? null : fontFamily(look.text, look.fonts),
  }
}
