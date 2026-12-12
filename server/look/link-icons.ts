// The artist's own icons for their link buttons, such as the logo of a social site. They sit beside the
// site's other pictures, named `link-<key>.webp`; a link keeps its icon once the settings are saved.
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { ownIconKey } from '../../shared/types'
import { decode, pipeline } from '../files/images'
import { SITE_DIR } from './backdrop'

/** Shown at about 20px; this is sharp on any screen. */
const EDGE = 96
const DAY = 24 * 60 * 60 * 1000

export const linkIconPath = (key: string) => path.join(SITE_DIR, `link-${key}.webp`)

/** Stores an icon (its see-through parts kept) and returns its key. */
export async function storeLinkIcon(file: File): Promise<string> {
  const { input } = await decode(file)
  const image = await pipeline(input)
    .resize(EDGE, EDGE, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer()

  const key = randomBytes(8).toString('hex')
  fs.writeFileSync(linkIconPath(key), image)

  return key
}

/** Deletes the icons no link uses any more. One uploaded in the last day is left alone: its link may not be saved yet. */
export function dropUnusedLinkIcons(icons: string[]) {
  const kept = icons.map(ownIconKey).map((key) => `link-${key}.webp`)

  for (const file of fs.readdirSync(SITE_DIR)) {
    if (!file.startsWith('link-') || kept.includes(file)) continue

    const full = path.join(SITE_DIR, file)
    if (Date.now() - fs.statSync(full).mtimeMs > DAY) fs.rmSync(full, { force: true })
  }
}
