// Rewards the artist uses on a commission. A discount comes off the commission's price at once, and goes
// back on if the artist takes the reward back, as long as nobody changed the price in between.
import type { Commission, LoyaltyOnCommission, Reward, UsedReward } from '../../shared/types'
import { touch } from '../commissions/commissions'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { now, type Row } from '../core/http'
import { commissionCard, getCards } from './cards'
import { loyaltyKey, progressFor } from './loyalty'
import { pointsChanges } from './stamps'

/** What a reward takes off a price, in cents. */
function discountOf(reward: Reward, price: number): number {
  if (reward.kind === 'percent') return Math.round((price * reward.value) / 100)
  if (reward.kind === 'amount') return Math.min(reward.value, price)

  return 0
}

function usedHere(commissionId: number): UsedReward[] {
  const rows = db
    .prepare('SELECT id, reward, discount FROM loyalty_used WHERE commission_id = ? ORDER BY id')
    .all(commissionId) as Row[]

  return rows.map((row) => ({ ...(JSON.parse(row.reward) as Reward), id: row.id, discount: row.discount }))
}

/**
 * The client's progress on this commission's card, as the artist sees it, with the other cards to move the
 * commission to. Null while no card is switched on, or the commission has no email address.
 */
export function loyaltyOnCommission(cm: Commission): LoyaltyOnCommission | null {
  const cards = getCards()
  const card = commissionCard(cm.id, cards)
  const key = loyaltyKey(cm.clientContact)
  if (!cards.some((one) => one.on) || !key) return null

  const choices = cards.map(({ id, name, on }) => ({ id, name, on }))

  return {
    card: card.id,
    cards: choices,
    progress: progressFor(card, key, cm),
    usedHere: usedHere(cm.id),
    changes: pointsChanges(key, card.id),
  }
}

export function applyReward(cm: Commission, round: number, at: number) {
  const card = commissionCard(cm.id)
  const key = loyaltyKey(cm.clientContact)
  if (!card.on || !key) return fail(400, 'This client has no loyalty card.')

  // Checked and stored in one go, so the same reward can never be used twice at once.
  db.transaction(() => {
    const reward = progressFor(card, key).ready.find((one) => one.round === round && one.at === at)
    if (!reward) return fail(400, 'This reward is not ready to use, or it was used already.')
    if (reward.kind !== 'gift' && cm.price === null) {
      return fail(400, 'Set a price on this commission first, so the discount can come off it.')
    }

    const discount = discountOf(reward, cm.price ?? 0)
    const priceAfter = cm.price === null ? null : cm.price - discount
    const { round: _round, state: _state, ...kept } = reward

    db.prepare(
      `INSERT INTO loyalty_used (contact, card, commission_id, reward, discount, price_after, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(key, card.id, cm.id, JSON.stringify(kept), discount, priceAfter, now())

    if (discount) db.prepare('UPDATE commissions SET price = ? WHERE id = ?').run(priceAfter, cm.id)
  })()

  touch(cm.id)
}

/**
 * Takes a used reward back: it is ready again. A discount goes back onto the price only while the price
 * is still what the discount left; a price changed since is left alone, and the artist is told.
 */
export function undoReward(cm: Commission, usedId: number): string | undefined {
  const row = db
    .prepare('SELECT discount, price_after FROM loyalty_used WHERE id = ? AND commission_id = ?')
    .get(usedId, cm.id) as Row | undefined
  if (!row) return fail(404, 'That reward was not used on this commission.')

  const untouched = row.discount > 0 && cm.price !== null && cm.price === row.price_after

  db.transaction(() => {
    db.prepare('DELETE FROM loyalty_used WHERE id = ?').run(usedId)
    if (untouched) db.prepare('UPDATE commissions SET price = ? WHERE id = ?').run(cm.price + row.discount, cm.id)
  })()

  touch(cm.id)
  if (row.discount > 0 && !untouched) return 'The price was changed since the discount, so it was left as it is.'
}
