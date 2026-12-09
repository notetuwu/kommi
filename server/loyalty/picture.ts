// The loyalty card's own pictures: the card itself, and a stamp of the artist's own. The card is cut to
// the card's shape, so it lines up with the template the artist painted it over; the stamp is a square
// that keeps its see-through parts. Each is stored under a fresh name on every upload, so browsers can
// keep it for good.
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { CARD, type Loyalty } from '../../shared/types'
import { DATA_DIR } from '../core/db'
import { decode, pipeline } from '../files/images'
import { getLoyalty, saveLoyalty } from './loyalty'

const DIR = path.join(DATA_DIR, 'uploads', 'loyalty')

fs.mkdirSync(DIR, { recursive: true })

/** Twice the card's units: sharp on any screen, and the size the template is drawn at. */
const SCALE = 2
/** A stamp is small on the card; this is plenty for a phone's sharp screen. */
const STAMP_EDGE = 256

export type PictureKind = 'card' | 'stamp'

export const loyaltyPicturePath = (kind: PictureKind, key: string) => path.join(DIR, `${kind}-${key}.webp`)

const field = (kind: PictureKind) => (kind === 'card' ? 'picture' : 'stampImage')

/** Keeps this picture's new key (or none), and deletes every file that no setting uses any more. */
function keep(kind: PictureKind, key: string): Loyalty {
  const next = saveLoyalty({ ...getLoyalty(), [field(kind)]: key })
  const kept = [`card-${next.picture}.webp`, `stamp-${next.stampImage}.webp`]

  for (const file of fs.readdirSync(DIR)) {
    if (!kept.includes(file)) fs.rmSync(path.join(DIR, file), { force: true })
  }

  return next
}

export async function storeLoyaltyPicture(kind: PictureKind, file: File): Promise<Loyalty> {
  const { input } = await decode(file)
  const resized =
    kind === 'card'
      ? pipeline(input).resize(CARD.width * SCALE, CARD.height * SCALE, { fit: 'cover' })
      : pipeline(input).resize(STAMP_EDGE, STAMP_EDGE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  const picture = await resized.webp({ quality: 86 }).toBuffer()

  const key = randomBytes(8).toString('hex')
  fs.writeFileSync(loyaltyPicturePath(kind, key), picture)

  return keep(kind, key)
}

export const removeLoyaltyPicture = (kind: PictureKind) => keep(kind, '')
