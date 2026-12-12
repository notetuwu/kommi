// Font files the artist uploaded for the site's lettering. Like the background picture, each is stored
// under a fresh name, so browsers can keep it for good.
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import {
  type FontFormat,
  fontName,
  MAX_FONT_BYTES,
  MAX_FONTS,
  type OwnFont,
  ownFontId,
  type SiteSettings,
} from '../../shared/types'
import { fail } from '../core/errors'
import { getSettings } from '../site/settings'
import { saveLook, sitePath } from './backdrop'

const MIME: Record<FontFormat, string> = {
  woff2: 'font/woff2',
  woff: 'font/woff',
  ttf: 'font/ttf',
  otf: 'font/otf',
}

export const fontMime = (format: FontFormat) => MIME[format]

/** What a font file is, from how it begins. Its name and the type the browser claims are never trusted. */
export function sniffFont(head: Buffer): FontFormat | null {
  const tag = head.subarray(0, 4).toString('latin1')
  if (tag === 'wOF2') return 'woff2'
  if (tag === 'wOFF') return 'woff'
  if (tag === 'OTTO') return 'otf'
  if (tag === 'true' || head.readUInt32BE(0) === 0x00010000) return 'ttf'

  return null
}

/** Stores an uploaded font and returns the settings, which now list it. */
export async function storeFont(file: File): Promise<SiteSettings> {
  const { look } = getSettings()
  if (look.fonts.length >= MAX_FONTS) return fail(400, `There can be up to ${MAX_FONTS} fonts of your own.`)
  if (file.size > MAX_FONT_BYTES) return fail(413, `"${file.name}" is larger than 10 MB.`)

  const data = Buffer.from(await file.arrayBuffer())
  const format = data.length >= 12 ? sniffFont(data) : null
  if (!format) return fail(400, 'Fonts can be TTF, OTF, WOFF or WOFF2 files.')

  const font: OwnFont = { key: randomBytes(8).toString('hex'), name: fontName(file.name), format }

  fs.writeFileSync(sitePath(font), data)

  return saveLook({ fonts: [...look.fonts, font] })
}

/** Removes an uploaded font. Lettering that used it goes back to the standard font. */
export function removeFont(key: string): SiteSettings {
  const { look } = getSettings()
  const id = ownFontId(key)

  return saveLook({
    fonts: look.fonts.filter((font) => font.key !== key),
    headings: look.headings === id ? 'serif' : look.headings,
    text: look.text === id ? 'sans' : look.text,
  })
}

/** An uploaded font by its key, as it is stored now. */
export const findFont = (key: string) => getSettings().look.fonts.find((font) => font.key === key)
