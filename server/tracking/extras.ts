// Extras on a running commission: what a client can still ask for, and adding or taking away extras.
import { ACTIVE, type Addon, addonFits, type ChosenAddon, type Commission, type ExtraRequest } from '../../shared/types'
import { db } from '../core/db'
import { now, type Row } from '../core/http'
import { activeAddons, addonAmount } from '../requests/slots'
import { getSettings } from '../site/settings'

/** More than this waiting for an answer at once is surely not meant. */
export const MAX_WAITING = 5

const mapRequest = (r: Row): ExtraRequest => ({
  id: r.id,
  name: r.name,
  qty: r.qty,
  amount: r.amount,
  status: r.status === 'accepted' || r.status === 'declined' ? r.status : 'pending',
  createdAt: r.created_at,
})

/** What the client has asked for, newest first. Accepted ones are part of the commission, so they are left out. */
export function extraRequests(commissionId: number): ExtraRequest[] {
  const rows = db
    .prepare("SELECT * FROM extra_requests WHERE commission_id = ? AND status != 'accepted' ORDER BY id DESC")
    .all(commissionId) as Row[]

  return rows.map(mapRequest)
}

export const pendingExtra = (commissionId: number, id: number): ExtraRequest | null => {
  const row = db
    .prepare("SELECT * FROM extra_requests WHERE id = ? AND commission_id = ? AND status = 'pending'")
    .get(id, commissionId) as Row | undefined
  return row ? mapRequest(row) : null
}

/** The type a commission was ordered as. Types can be renamed or deleted, and then there is none. */
const typeOf = (cm: Commission) =>
  db.prepare('SELECT id, price, on_request FROM commission_types WHERE name = ?').get(cm.typeName) as
    | { id: number; price: number; on_request: number }
    | undefined

/**
 * The price a share is worked out from: the type's starting price, or else (also for a type whose price is
 * agreed with each client) the price without any extras.
 */
const basePrice = (cm: Commission) => {
  const type = typeOf(cm)
  if (type && !type.on_request) return type.price

  return Math.max(0, (cm.price ?? 0) - cm.addons.reduce((sum, addon) => sum + addon.amount, 0))
}

export const priceExtra = (cm: Commission, addon: Addon, asked: number): ChosenAddon => {
  const qty = addon.multiple ? Math.min(Math.max(asked, 1), 10) : 1
  return { name: addon.name, qty, amount: addonAmount(addon, basePrice(cm)) * qty }
}

/** The extras that fit this commission. One that can only be had once is left out when it is already there. */
export function fittingExtras(cm: Commission): Addon[] {
  const typeId = typeOf(cm)?.id ?? null
  const taken = new Set([
    ...cm.addons.map((addon) => addon.name),
    ...extraRequests(cm.id)
      .filter((request) => request.status === 'pending')
      .map((request) => request.name),
  ])

  return activeAddons().filter((addon) => addonFits(addon, typeId) && (addon.multiple || !taken.has(addon.name)))
}

/** What the client can ask for right now: nothing while the artist has it switched off, or when no work is going on. */
export const offeredExtras = (cm: Commission): Addon[] =>
  getSettings().lateExtras && ACTIVE.includes(cm.status) ? fittingExtras(cm) : []

function store(cm: Commission, addons: ChosenAddon[], change: number) {
  db.prepare('UPDATE commissions SET addons = ?, price = ?, deposit = ?, updated_at = ? WHERE id = ?').run(
    JSON.stringify(addons),
    // With no price agreed yet there is nothing to add to.
    cm.price === null ? null : Math.max(0, cm.price + change),
    // The deposit stays what it was: a later extra must not ask for a second one.
    cm.depositOwn ?? (cm.price === null ? null : cm.deposit),
    now(),
    cm.id,
  )
}

export const addExtra = (cm: Commission, extra: ChosenAddon) => store(cm, [...cm.addons, extra], extra.amount)

/**
 * A tip that came with a payment: it is listed with the extras and raises the price by as much, so
 * what is still owed stays what it was before the tip.
 */
export function addTip(cm: Commission, tip: unknown) {
  const amount = Number(tip)
  if (Number.isInteger(amount) && amount > 0) addExtra(cm, { name: 'Tip', qty: 1, amount })
}

export const removeExtra = (cm: Commission, index: number) =>
  store(
    cm,
    cm.addons.filter((_, i) => i !== index),
    -cm.addons[index].amount,
  )
