// Where a client's points on one card come from: their finished commissions on that card, and the points
// the artist added or took off by hand on it. Both are read in the order they happened, so every stamp
// names what earned it.
import type { Loyalty, PointsChange, Stamp } from '../../shared/types'
import { db } from '../core/db'
import type { Row } from '../core/http'
import { cardFor, getCards } from './cards'

export interface Finished {
  count: number
  spent: number
}

/** The points finished commissions bring, before anything the artist changed by hand. */
export function pointsFor(card: Loyalty, { count, spent }: Finished): number {
  if (card.earn === 'spent') return Math.floor(spent / card.perAmount)

  return count * card.perCommission
}

/** The points the artist added (positive) or took off (negative) for this address on this card, oldest first. */
export function pointsChanges(key: string, cardId: number): PointsChange[] {
  const rows = db
    .prepare(
      `SELECT id, points, note, created_at FROM loyalty_points
       WHERE contact = ? AND card = ?
       ORDER BY created_at, id`,
    )
    .all(key, cardId) as Row[]

  return rows.map((row) => ({ id: row.id, points: row.points, note: row.note, createdAt: row.created_at }))
}

/** The client's finished commissions on this card; one without a card of its own is on the standard card. */
function finishedUnder(key: string, card: Loyalty): Row[] {
  const cards = getCards()
  const rows = db
    .prepare(
      `SELECT title, COALESCE(price, 0) AS price, COALESCE(completed_at, updated_at) AS finished_at, loyalty_card
       FROM commissions
       WHERE status = 'completed' AND LOWER(TRIM(client_contact)) = ?
       ORDER BY finished_at, id`,
    )
    .all(key) as Row[]

  return rows.filter((row) => cardFor(cards, row.loyalty_card).id === card.id)
}

type Happening = { at: string; commission?: Row; change?: PointsChange }

/**
 * Every stamp the client has, oldest first: one per point a commission earned, one per point the artist
 * added. Points taken off remove the newest stamps, and never go below none.
 */
export function earnedUnder(card: Loyalty, key: string): { stamps: Stamp[]; finished: Finished } {
  const commissions = finishedUnder(key, card)
  const happenings: Happening[] = [
    ...commissions.map((commission) => ({ at: String(commission.finished_at), commission })),
    ...pointsChanges(key, card.id).map((change) => ({ at: change.createdAt, change })),
  ].sort((a, b) => a.at.localeCompare(b.at))

  const stamps: Stamp[] = []
  const finished: Finished = { count: 0, spent: 0 }

  for (const { commission, change } of happenings) {
    if (commission) {
      const before = pointsFor(card, finished)
      finished.count++
      finished.spent += commission.price
      const after = pointsFor(card, finished)

      for (let point = before; point < after; point++) {
        stamps.push({ title: commission.title, finishedAt: commission.finished_at })
      }
    }

    if (change && change.points > 0) {
      for (let point = 0; point < change.points; point++) {
        stamps.push({ title: change.note, finishedAt: change.createdAt, added: true })
      }
    }

    if (change && change.points < 0) stamps.splice(Math.max(0, stamps.length + change.points))
  }

  return { stamps, finished }
}

/** Adds points to (or takes them off) one card of the client under this address. */
export function changePoints(key: string, cardId: number, points: number, note: string) {
  db.prepare('INSERT INTO loyalty_points (contact, card, points, note, created_at) VALUES (?, ?, ?, ?, ?)').run(
    key,
    cardId,
    points,
    note,
    new Date().toISOString(),
  )
}

/** Undoes one change, but only one made for this address on this card. */
export function removePointsChange(key: string, cardId: number, changeId: number): boolean {
  const remove = db.prepare('DELETE FROM loyalty_points WHERE id = ? AND contact = ? AND card = ?')

  return remove.run(changeId, key, cardId).changes > 0
}
