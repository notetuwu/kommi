// The loyalty card. Points are never stored: they are counted from the finished commissions under a
// client's email address, so editing, importing or deleting a commission changes them by itself.
import {
  ACTIVE,
  type CardState,
  type Commission,
  cleanLoyalty,
  type Loyalty,
  type LoyaltyProgress,
  lookOf,
  type Reward,
  type RewardState,
  rewardKey,
  type Stamp,
} from '../../shared/types'
import { normContact } from '../commissions/clients'
import { db } from '../core/db'
import type { Row } from '../core/http'
import { looksLikeEmail } from '../mail/mail'

export function getLoyalty(): Loyalty {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'loyalty'").get() as Row | undefined
  try {
    return cleanLoyalty(row ? JSON.parse(row.value) : null)
  } catch {
    return cleanLoyalty(null)
  }
}

export function saveLoyalty(next: Loyalty): Loyalty {
  const card = cleanLoyalty(next)
  db.prepare(
    "INSERT INTO settings (key, value) VALUES ('loyalty', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
  ).run(JSON.stringify(card))

  return card
}

/** The address points are kept under, or '' when the contact is not an email address. */
export const loyaltyKey = (contact: string) => (looksLikeEmail(contact.trim()) ? normContact(contact) : '')

interface Finished {
  count: number
  spent: number
}

/** The client's finished commissions, in the order they were finished. */
function finishedUnder(key: string): Row[] {
  return db
    .prepare(
      `SELECT title, COALESCE(price, 0) AS price, COALESCE(completed_at, updated_at) AS finished_at
       FROM commissions
       WHERE status = 'completed' AND LOWER(TRIM(client_contact)) = ?
       ORDER BY finished_at, id`,
    )
    .all(key) as Row[]
}

function pointsFor(card: Loyalty, { count, spent }: Finished): number {
  if (card.earn === 'spent') return Math.floor(spent / card.perAmount)

  return count * card.perCommission
}

/** One stamp for every point, each naming the commission that earned it. */
function stampsFor(card: Loyalty, finished: Row[]): Stamp[] {
  const stamps: Stamp[] = []
  let spent = 0

  for (const [at, row] of finished.entries()) {
    const before = pointsFor(card, { count: at, spent })
    spent += row.price
    const after = pointsFor(card, { count: at + 1, spent })

    for (let point = before; point < after; point++) stamps.push({ title: row.title, finishedAt: row.finished_at })
  }

  return stamps
}

/** How many times each reward was used already, by what it is (see rewardKey). */
function usedUnder(key: string): Map<string, number> {
  const rows = db.prepare('SELECT reward FROM loyalty_used WHERE contact = ?').all(key) as Row[]
  const used = new Map<string, number>()

  for (const row of rows) {
    const which = rewardKey(JSON.parse(row.reward) as Reward)
    used.set(which, (used.get(which) ?? 0) + 1)
  }

  return used
}

/**
 * Every card's rewards, as they stand: collected ones count as used, from the first card on, as often
 * as a reward of that kind was used. So a reward moved to another point, or a card made smaller or
 * bigger, never turns a used reward into a ready one again.
 */
function rewardStates(card: Loyalty, total: number, rounds: number, used: Map<string, number>): RewardState[][] {
  const left = new Map(used)
  const stateOf = (on: number, reward: Reward): RewardState['state'] => {
    if ((on - 1) * card.size + reward.at > total) return 'locked'

    const which = rewardKey(reward)
    const spent = left.get(which) ?? 0
    if (!spent) return 'ready'
    left.set(which, spent - 1)

    return 'used'
  }

  return Array.from({ length: rounds }, (_, at) =>
    card.rewards.map((reward) => ({ ...reward, round: at + 1, state: stateOf(at + 1, reward) })),
  )
}

/** A client's card. With a commission that is still running, it also tells what that one will add. */
export function progressFor(card: Loyalty, key: string, running?: Commission): LoyaltyProgress {
  const rows = finishedUnder(key)
  const finished = { count: rows.length, spent: rows.reduce((sum, row) => sum + row.price, 0) }
  const total = pointsFor(card, finished)
  const stamps = stampsFor(card, rows)
  const used = usedUnder(key)

  // Without new cards, a full card stays full.
  const full = !card.repeat && total >= card.size
  const round = full ? 1 : Math.floor(total / card.size) + 1
  const filled = full ? card.size : total % card.size

  const adds = running && ACTIVE.includes(running.status)
  const after = adds ? pointsFor(card, { count: finished.count + 1, spent: finished.spent + (running.price ?? 0) }) : 0
  const coming = adds ? Math.min(after - total, card.size - filled) : 0

  const states = rewardStates(card, total, round, used)
  const cards: CardState[] = Array.from({ length: round }, (_, at) => ({
    round: at + 1,
    filled: at + 1 === round ? filled : card.size,
    rewards: states[at],
    stamps: stamps.slice(at * card.size, at * card.size + card.size),
  }))

  const ready = cards.flatMap((one) => one.rewards).filter((reward) => reward.state === 'ready')

  return {
    cards,
    look: lookOf(card),
    total,
    round,
    filled,
    coming: Math.max(0, coming),
    rewards: states[round - 1],
    ready,
  }
}

/**
 * The card on a client's tracking page: only while the artist has one, and only once the commission is
 * accepted. The contact on a request is whatever the sender typed, so before the artist has looked at it,
 * it must not show anybody's points.
 */
export function loyaltyOnTrack(cm: Commission): LoyaltyProgress | null {
  const card = getLoyalty()
  const key = loyaltyKey(cm.clientContact)
  const shown = ACTIVE.includes(cm.status) || cm.status === 'completed'
  if (!card.on || !key || !shown) return null

  const progress = progressFor(card, key, cm)

  return contactConfirmed(cm.id) ? progress : withoutTitles(progress)
}

const contactConfirmed = (id: number) =>
  (db.prepare('SELECT contact_confirmed FROM commissions WHERE id = ?').get(id) as Row | undefined)
    ?.contact_confirmed === 1

/**
 * The card without the names of the client's other commissions. A request from the form that was not
 * confirmed from its inbox may carry someone else's address; its sender then sees points and dates, but
 * not what that person commissioned.
 */
function withoutTitles(progress: LoyaltyProgress): LoyaltyProgress {
  const cards = progress.cards.map((one) => ({
    ...one,
    stamps: one.stamps.map((stamp) => ({ ...stamp, title: '' })),
  }))

  return { ...progress, cards }
}
