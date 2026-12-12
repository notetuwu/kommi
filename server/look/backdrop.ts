// The pictures that belong to the site itself: the one behind the public pages (one per mode) and the app icon.
// Each is stored under a fresh name on every upload, so browsers can keep it for good and still pick up a new one at once.
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { fontFile, type Look, type Mode, type OwnFont, type SiteSettings } from '../../shared/types'
import { DATA_DIR, db } from '../core/db'
import { decode, pipeline } from '../files/images'
import { getSettings } from '../site/settings'

export const SITE_DIR = path.join(DATA_DIR, 'uploads', 'site')
const DIR = SITE_DIR

fs.mkdirSync(DIR, { recursive: true })

/** Wide enough for large screens; anything bigger only slows the page down. */
const MAX_EDGE = 2880

export const backdropPath = (key: string) => path.join(DIR, `background-${key}.webp`)

/** Which of the two pictures a request is about: the one for dark mode, or the one for light mode. */
export const backdropMode = (value: unknown): Mode => (value === 'dark' ? 'dark' : 'light')

/** The app icon: a square PNG, which every browser and phone accepts. */
export const iconPath = (key: string) => path.join(DIR, `icon-${key}.png`)
/** A moving icon is kept as a GIF as well, for the browsers that show one in their tabs. */
export const movingIconPath = (key: string) => path.join(DIR, `icon-${key}.gif`)
const ICON_EDGE = 512
const MOVING_EDGE = 128

const field = (mode: Mode) => (mode === 'dark' ? 'backgroundImageDark' : 'backgroundImage')

/** Where an uploaded font is kept. */
export const sitePath = (font: OwnFont) => path.join(DIR, fontFile(font))

/** Saves what changed about the site's own pictures and fonts, and deletes the files no longer in use. */
export function saveLook(change: Partial<Look>): SiteSettings {
  const settings = getSettings()
  const look: Look = { ...settings.look, ...change }
  const next = { ...settings, look }

  db.prepare(
    "INSERT INTO settings (key, value) VALUES ('site', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
  ).run(JSON.stringify(next))

  const kept = [
    `background-${look.backgroundImage}.webp`,
    `background-${look.backgroundImageDark}.webp`,
    `icon-${look.icon}.png`,
    `icon-${look.icon}.gif`,
    ...look.fonts.map(fontFile),
  ]

  // Pictures of questions and link buttons are kept with the settings, and cleared up when they are uploaded.
  const ownCleanUp = (file: string) => file.startsWith('question-') || file.startsWith('link-')
  for (const file of fs.readdirSync(DIR))
    if (!kept.includes(file) && !ownCleanUp(file)) fs.rmSync(path.join(DIR, file), { force: true })

  return next
}

const saveKey = (name: 'backgroundImage' | 'backgroundImageDark' | 'icon', key: string, more: Partial<Look> = {}) =>
  saveLook({ [name]: key, ...more })

/** Stores a new background picture for one mode (re-encoded, which also drops location data) and returns the settings. */
export async function storeBackdrop(file: File, mode: Mode): Promise<SiteSettings> {
  const { input } = await decode(file)
  // A moving picture keeps moving.
  const image = await pipeline(input)
    .resize(MAX_EDGE, MAX_EDGE, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer()

  const key = randomBytes(8).toString('hex')

  fs.writeFileSync(backdropPath(key), image)

  return saveKey(field(mode), key)
}

export const removeBackdrop = (mode: Mode): SiteSettings => saveKey(field(mode), '')

/**
 * Stores a new app icon and returns the settings. A picture that is not square is fitted in whole, with
 * clear edges. A moving GIF is kept moving too: squared off from its middle, beside a still of its first frame.
 */
export async function storeIcon(file: File): Promise<SiteSettings> {
  const { input, format } = await decode(file)
  const key = randomBytes(8).toString('hex')
  const frames = format.ext === 'gif' ? ((await sharp(input, { animated: true }).metadata()).pages ?? 1) : 1
  if (frames > 1) {
    const moving = await sharp(input, { animated: true, limitInputPixels: 60_000_000 })
      .resize(MOVING_EDGE, MOVING_EDGE, { fit: 'cover' })
      .gif()
      .toBuffer()

    const still = await sharp(input, { limitInputPixels: 60_000_000 })
      .resize(ICON_EDGE, ICON_EDGE, { fit: 'cover' })
      .png({ compressionLevel: 9 })
      .toBuffer()

    fs.writeFileSync(movingIconPath(key), moving)
    fs.writeFileSync(iconPath(key), still)

    return saveKey('icon', key, { iconAnimated: true })
  }

  const image = await sharp(input, { limitInputPixels: 60_000_000 })
    .rotate()
    .resize(ICON_EDGE, ICON_EDGE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toBuffer()

  fs.writeFileSync(iconPath(key), image)

  return saveKey('icon', key, { iconAnimated: false })
}

export const removeIcon = (): SiteSettings => saveKey('icon', '', { iconAnimated: false })

/** A picture that goes with one of the artist's questions on the request form. */
export const questionImagePath = (key: string) => path.join(DIR, `question-${key}.webp`)

/** Stores a picture for a question and returns its key; the question keeps it once the settings are saved. */
export async function storeQuestionImage(file: File): Promise<string> {
  const { input } = await decode(file)
  const image = await pipeline(input)
    .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer()

  const key = randomBytes(8).toString('hex')
  fs.writeFileSync(questionImagePath(key), image)

  return key
}

/** Deletes the question pictures no question uses any more. One just uploaded is left alone: its question may not be saved yet. */
export function dropUnusedQuestionImages(inUse: string[]) {
  const kept = inUse.map((key) => `question-${key}.webp`)
  for (const file of fs.readdirSync(DIR)) {
    if (!file.startsWith('question-') || kept.includes(file)) continue
    const full = path.join(DIR, file)
    if (Date.now() - fs.statSync(full).mtimeMs > 24 * 60 * 60 * 1000) fs.rmSync(full, { force: true })
  }
}
