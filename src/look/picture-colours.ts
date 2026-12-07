import type { Mode, Palette } from '../../shared/types'
import { type Hsv, toHex, toHsv } from '../ui/colour-math'
import { contrast } from './contrast'
import { paletteFrom } from './suggest'

/* Colours read from a background picture, made into a light and a dark palette that sit well with it. */

/** What a picture is made of: its overall tint, and its most striking colours, the strongest first. */
interface PictureColours {
  /** The picture's general cast, faint where the picture is mostly grey. */
  tint: string
  /** Colourful parts of the picture, each of a clearly different hue. */
  vivid: string[]
}

const BINS = 24
const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

async function readPicture(url: string): Promise<PictureColours> {
  const image = new Image()

  image.src = url
  await image.decode()
  const size = 64
  const canvas = document.createElement('canvas')

  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('This browser cannot read pictures.')
  context.drawImage(image, 0, 0, size, size)
  const { data } = context.getImageData(0, 0, size, size)

  // Per slice of the colour wheel: how much of the picture it covers, how vivid that is, and its mean colour.
  const bins = Array.from({ length: BINS }, () => ({ count: 0, vivid: 0, r: 0, g: 0, b: 0 }))
  let saturation = 0
  let pixels = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
    const hex = `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`
    const { h, s, v } = toHsv(hex)

    pixels++
    saturation += s * v
    if (s < 0.12 || v < 0.15) continue
    const bin = bins[Math.floor(h / (360 / BINS)) % BINS]

    bin.count++
    // Strong, bright colour counts for more than a wide grey-ish area.
    const weight = s * s * v

    bin.vivid += weight
    bin.r += r * weight
    bin.g += g * weight
    bin.b += b * weight
  }

  const mean = (bin: (typeof bins)[number]): Hsv => {
    const hex = `#${[bin.r, bin.g, bin.b]
      .map((n) =>
        Math.round(n / bin.vivid)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`
    return toHsv(hex)
  }

  const widest = bins.reduce((a, b) => (b.count > a.count ? b : a))
  const cast = widest.count ? mean(widest) : { h: 0, s: 0, v: 0 }
  const tint = toHex({ h: cast.h, s: pixels ? Math.min(1, (saturation / pixels) * 1.4) : 0, v: 0.6 })

  const vivid: Hsv[] = []
  for (const bin of [...bins].sort((a, b) => b.vivid - a.vivid)) {
    if (bin.vivid < 0.4 || vivid.length >= 3) break
    const colour = mean(bin)
    if (vivid.every((other) => hueGap(other.h, colour.h) >= 40)) vivid.push(colour)
  }

  return { tint, vivid: vivid.map(toHex) }
}

/**
 * Yellows and yellow-greens turn to mud when they are made deep enough for a light page. Gold is
 * moved towards rust and yellow-green towards leaf green, which stay clear colours when dark.
 */
function clearHue(hue: number): number {
  if (hue >= 35 && hue < 60) return 22 + (hue - 35) * 0.5
  if (hue >= 60 && hue <= 90) return 95 + (hue - 60) / 3

  return hue
}

/** The accent made to show up on this mode's panels: deep enough on light ones, bright enough on dark ones. */
function fitAccent(colour: string, surface: string, mode: Mode): string {
  const { h, s, v } = toHsv(colour)
  let shade: Hsv =
    mode === 'dark'
      ? { h, s: Math.min(0.75, Math.max(0.45, s)), v: Math.max(0.85, v) }
      : { h: clearHue(h), s: Math.min(0.85, Math.max(0.62, s * 1.2)), v: Math.min(0.62, Math.max(0.56, v)) }

  for (let step = 0; step < 12 && contrast(toHex(shade), surface) < 3; step++)
    shade = mode === 'dark' ? { ...shade, s: shade.s * 0.88 } : { ...shade, v: shade.v * 0.92 }

  return toHex(shade)
}

/**
 * The page for light mode. It carries more of the picture's colour than a page made from an accent
 * does: next to a picture, plain white looks cut out of it.
 */
function lightPage(tint: string): Pick<Palette, 'background' | 'surface' | 'ink'> {
  const { h, s } = toHsv(tint)
  const strength = Math.min(1, s * 2.5)

  return {
    background: toHex({ h, s: 0.03 + 0.11 * strength, v: 0.95 }),
    surface: toHex({ h, s: 0.01 + 0.04 * strength, v: 0.99 }),
    ink: toHex({ h, s: 0.45 * strength, v: 0.17 }),
  }
}

/** A palette and accent for one mode, taken from the picture shown in that mode. */
async function modeFrom(url: string, mode: Mode, fallbackAccent: string) {
  const picture = await readPicture(url)
  const page = mode === 'light' ? lightPage(picture.tint) : paletteFrom(picture.tint, mode)
  const [first, second] = picture.vivid
  const accent = fitAccent(first ?? fallbackAccent, page.surface, mode)
  const glow = second ? fitAccent(second, page.background, mode) : ''
  const palette: Palette = { ...page, link: '', muted: '', line: '', glow }

  return { palette, accent }
}

/**
 * Light and dark colours that go with the background pictures. Each mode follows its own picture,
 * or the only one there is.
 */
export async function coloursFromPictures(light: string, dark: string, accent: string) {
  const [forLight, forDark] = await Promise.all([modeFrom(light, 'light', accent), modeFrom(dark, 'dark', accent)])
  return { light: forLight.palette, dark: forDark.palette, accent: forLight.accent, accentDark: forDark.accent }
}
