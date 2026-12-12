// The loyalty cards' own pictures: each card's picture, and a stamp of the artist's own. The card is cut to
// the card's shape, so it lines up with the template the artist painted it over; the stamp is a square
// that keeps its see-through parts. Each is stored under a fresh name on every upload, so browsers can
// keep it for good.
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { CARD, type LoyaltyCards } from '../../shared/types'
import { DATA_DIR } from '../core/db'
import { decode, pipeline } from '../files/images'
import { findCard, getCards, loyaltyCards, saveCard } from './cards'

const DIR = path.join(DATA_DIR, 'uploads', 'loyalty')

fs.mkdirSync(DIR, { recursive: true })

/** Twice the card's units: sharp on any screen, and the size the template is drawn at. */
const SCALE = 2
/** A stamp is small on the card; this is plenty for a phone's sharp screen. */
const STAMP_EDGE = 256

export type PictureKind = 'card' | 'stamp'

export const loyaltyPicturePath = (kind: PictureKind, key: string) => path.join(DIR, `${kind}-${key}.webp`)

const field = (kind: PictureKind) => (kind === 'card' ? 'picture' : 'stampImage')

/** Deletes every picture that no card uses any more. */
export function sweepLoyaltyPictures() {
  const kept = getCards().flatMap((card) => [`card-${card.picture}.webp`, `stamp-${card.stampImage}.webp`])

  for (const file of fs.readdirSync(DIR)) {
    if (!kept.includes(file)) fs.rmSync(path.join(DIR, file), { force: true })
  }
}

/** Keeps this card's new picture key (or none), and lets go of the picture it had. */
function keep(cardId: number, kind: PictureKind, key: string): LoyaltyCards {
  saveCard({ ...findCard(cardId), [field(kind)]: key })
  sweepLoyaltyPictures()

  return loyaltyCards()
}

export async function storeLoyaltyPicture(cardId: number, kind: PictureKind, file: File): Promise<LoyaltyCards> {
  findCard(cardId)

  const { input } = await decode(file)
  const resized =
    kind === 'card'
      ? pipeline(input).resize(CARD.width * SCALE, CARD.height * SCALE, { fit: 'cover' })
      : pipeline(input).resize(STAMP_EDGE, STAMP_EDGE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  const picture = await resized.webp({ quality: 86 }).toBuffer()

  const key = randomBytes(8).toString('hex')
  fs.writeFileSync(loyaltyPicturePath(kind, key), picture)

  return keep(cardId, kind, key)
}

export const removeLoyaltyPicture = (cardId: number, kind: PictureKind) => keep(cardId, kind, '')
