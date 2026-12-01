// The picture behind the public pages. One file at a time, stored under a fresh name on every upload,
// so browsers can keep it for good and still pick up a new one at once.
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { DATA_DIR, db } from './db'
import { decode } from './images'
import { getSettings } from './settings'
import type { SiteSettings } from '../shared/types'

const DIR = path.join(DATA_DIR, 'uploads', 'site')
fs.mkdirSync(DIR, { recursive: true })

/** Wide enough for large screens; anything bigger only slows the page down. */
const MAX_EDGE = 2880

export const backdropPath = (key: string) => path.join(DIR, `background-${key}.webp`)

function saveKey(key: string): SiteSettings {
  const settings = getSettings()
  const next = { ...settings, look: { ...settings.look, backgroundImage: key } }
  db.prepare("INSERT INTO settings (key, value) VALUES ('site', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(JSON.stringify(next))
  for (const file of fs.readdirSync(DIR)) if (file !== `background-${key}.webp`) fs.rmSync(path.join(DIR, file), { force: true })
  return next
}

/** Stores a new background picture (re-encoded, which also drops location data) and returns the settings. */
export async function storeBackdrop(file: File): Promise<SiteSettings> {
  const { input } = await decode(file)
  const image = await sharp(input, { limitInputPixels: 60_000_000 }).rotate().resize(MAX_EDGE, MAX_EDGE, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer()
  const key = randomBytes(8).toString('hex')
  fs.writeFileSync(backdropPath(key), image)
  return saveKey(key)
}

export const removeBackdrop = (): SiteSettings => saveKey('')
