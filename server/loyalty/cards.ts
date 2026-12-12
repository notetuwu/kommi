// The artist's loyalty cards, kept together under one setting, the standard card first. Each card has an
// id that is never given out again, so points and rewards of a deleted card never turn up on a new one.
import { cleanLoyalty, type Loyalty, type LoyaltyCards, MAX_CARDS } from '../../shared/types'
import { db } from '../core/db'
import { fail } from '../core/errors'
import type { Row } from '../core/http'

interface Stored {
  cards: Loyalty[]
  /** The id the next new card gets. */
  nextId: number
}

/** The cards with ids that are whole, positive and each used once. */
function cardsOf(list: unknown[]): Loyalty[] {
  const cards = list.map((one) => cleanLoyalty(one as Partial<Loyalty>))

  return cards.filter((card, at) => cards.findIndex((other) => other.id === card.id) === at).slice(0, MAX_CARDS)
}

/** What the setting holds. Before there were several cards it held the one card: that is card 1 now. */
function fromStored(value: { cards?: unknown; nextId?: unknown } | null): Stored {
  if (!value || !Array.isArray(value.cards))
    return { cards: [cleanLoyalty({ ...(value as Partial<Loyalty>), id: 1 })], nextId: 2 }

  const cards = cardsOf(value.cards)
  const nextId = Math.max(Number(value.nextId) || 0, ...cards.map((card) => card.id + 1), 2)
  if (!cards.length) return { cards: [cleanLoyalty({ id: nextId })], nextId: nextId + 1 }

  return { cards, nextId }
}

function read(): Stored {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'loyalty'").get() as Row | undefined

  try {
    return fromStored(row ? JSON.parse(row.value) : null)
  } catch {
    return fromStored(null)
  }
}

function write(stored: Stored) {
  db.prepare(
    "INSERT INTO settings (key, value) VALUES ('loyalty', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
  ).run(JSON.stringify(stored))
}

/** Every card, the standard one first. There is always at least one. */
export const getCards = (): Loyalty[] => read().cards

/** The card stored on a commission: the standard card for none, or for a card that no longer exists. */
export const cardFor = (cards: Loyalty[], stored: number | null | undefined): Loyalty =>
  cards.find((card) => card.id === stored) ?? cards[0]

export function findCard(id: number): Loyalty {
  const card = getCards().find((one) => one.id === id)

  return card ?? fail(404, 'That card does not exist any more.')
}

/** Every card, and how many commissions are on each. */
export function loyaltyCards(): LoyaltyCards {
  const cards = getCards()
  const rows = db.prepare('SELECT loyalty_card, COUNT(*) AS n FROM commissions GROUP BY loyalty_card').all() as Row[]
  const commissions: Record<string, number> = Object.fromEntries(cards.map((card) => [card.id, 0]))

  for (const row of rows) {
    const id = cardFor(cards, row.loyalty_card).id
    commissions[id] += row.n
  }

  return { cards, commissions }
}

/** Saves one card's settings in place; its id stays as it is. */
export function saveCard(next: Loyalty): Loyalty {
  const stored = read()
  const card = cleanLoyalty(next)

  write({ ...stored, cards: stored.cards.map((one) => (one.id === card.id ? card : one)) })

  return card
}

/** A new card with the standard settings and its own name, switched off until the artist is ready. */
export function addCard(name: string): Loyalty {
  const stored = read()
  if (stored.cards.length >= MAX_CARDS) return fail(400, `You can have up to ${MAX_CARDS} cards.`)

  const card = cleanLoyalty({ id: stored.nextId, name })
  write({ cards: [...stored.cards, card], nextId: stored.nextId + 1 })

  return card
}

/**
 * Deletes a card. Its commissions go back to the standard card, and the points changed by hand and the
 * rewards used on it are removed with it.
 */
export function deleteCard(id: number) {
  const stored = read()
  findCard(id)
  if (stored.cards.length <= 1) return fail(400, 'There has to be at least one card.')

  db.transaction(() => {
    db.prepare('UPDATE commissions SET loyalty_card = NULL WHERE loyalty_card = ?').run(id)
    db.prepare('DELETE FROM loyalty_points WHERE card = ?').run(id)
    db.prepare('DELETE FROM loyalty_used WHERE card = ?').run(id)
    write({ ...stored, cards: stored.cards.filter((card) => card.id !== id) })
  })()
}

/** The card a commission is on. */
export function commissionCard(commissionId: number, cards = getCards()): Loyalty {
  const row = db.prepare('SELECT loyalty_card FROM commissions WHERE id = ?').get(commissionId) as Row | undefined

  return cardFor(cards, row?.loyalty_card)
}

/**
 * Puts a commission on another card. Its points move along by themselves, since they are counted, but a
 * reward used on it belongs to the card it came from: that has to be taken back first.
 */
export function setCommissionCard(commissionId: number, cardId: number) {
  const cards = getCards()
  const card = findCard(cardId)
  if (commissionCard(commissionId, cards).id === card.id) return

  const used = db.prepare('SELECT 1 FROM loyalty_used WHERE commission_id = ?').get(commissionId)
  if (used) return fail(400, 'A reward was used on this commission. Take it back first, then change the card.')

  const stored = card.id === cards[0].id ? null : card.id
  db.prepare('UPDATE commissions SET loyalty_card = ? WHERE id = ?').run(stored, commissionId)
}
