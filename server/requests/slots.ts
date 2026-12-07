// Slots: how many commissions can be open at once, per type and over the whole site.
import {
  ACTIVE,
  type Addon,
  addonFits,
  type ChosenAddon,
  type CommissionType,
  type SiteSettings,
} from '../../shared/types'
import { mapAddon, mapType } from '../commissions/model'
import { db } from '../core/db'
import { now, type Row } from '../core/http'
import { examplesByType } from '../look/showcase'
import { guardOn } from './guard'

/**
 * How many commissions of each type hold a slot. A request holds one from the moment it arrives, unless
 * the artist has slots taken only on acceptance (or the guard is on); a request that looks suspicious
 * never holds one, so fake requests cannot make the site look full.
 */
function slotsTaken(settings: SiteSettings): Row[] {
  const marks = ACTIVE.map(() => '?').join(',')
  const requests = settings.slotsOnAccept || guardOn(settings) ? '' : "OR (status = 'requested' AND flags = '[]')"

  return db
    .prepare(
      `SELECT type_name, COUNT(*) AS n FROM commissions WHERE status IN (${marks}) ${requests} GROUP BY type_name`,
    )
    .all(...ACTIVE) as Row[]
}

/**
 * The types on offer with their free slots, and what is free over the whole site. A slot held for someone
 * in the waitlist queue counts as taken, except for that person: pass the id of their place in `except`.
 */
export function availability(
  settings: SiteSettings,
  activeOnly = true,
  except = 0,
): { types: CommissionType[]; slotsLeft: number | null; full: boolean } {
  const rows = slotsTaken(settings)

  const taken = new Map(rows.map((r) => [r.type_name as string, r.n as number]))
  const held = db
    .prepare('SELECT type_id, COUNT(*) AS n FROM waitlist WHERE turn_until > ? AND id != ? GROUP BY type_id')
    .all(now(), except) as Row[]
  const heldFor = new Map(held.map((r) => [r.type_id as number | null, r.n as number]))
  const total = [...rows, ...held].reduce((sum, r) => sum + (r.n as number), 0)

  const typeRows = db
    .prepare(`SELECT * FROM commission_types ${activeOnly ? 'WHERE active = 1' : ''} ORDER BY sort, id`)
    .all() as Row[]
  const examples = examplesByType()
  const types = typeRows.map((r) => {
    const type = mapType(r)
    const used = (taken.get(type.name) ?? 0) + (heldFor.get(type.id) ?? 0)

    const slotsLeft = type.slots === null ? null : Math.max(0, type.slots - used)

    return { ...type, slotsLeft, examples: examples.get(type.id) ?? [] }
  })

  const slotsLeft = settings.slots > 0 ? Math.max(0, settings.slots - total) : null
  const offered = types.filter((t) => t.active)
  // Full when the site as a whole is, or when every type on offer has a limit and has reached it.
  const full = slotsLeft === 0 || (offered.length > 0 && offered.every((t) => t.slotsLeft === 0))

  return { types, slotsLeft, full }
}

export const activeAddons = (): Addon[] =>
  (db.prepare('SELECT * FROM addons WHERE active = 1 ORDER BY sort, id').all() as Row[]).map(mapAddon)

/** What one of an extra costs on top of a type's starting price `base`, in cents. */
export const addonAmount = (addon: Addon, base: number) => addon.price + Math.round((base * addon.percent) / 100)

/**
 * Prices the extras picked on the request form. `picked` is what the form sent: { "<id>": quantity }.
 * Anything unknown, switched off, malformed or not for this type is left out.
 */
export function priceAddons(picked: string, base: number, typeId: number | null, written = ''): ChosenAddon[] {
  let wanted: Record<string, unknown> = {}
  try {
    const parsed: unknown = JSON.parse(picked || '{}')
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) wanted = parsed as Record<string, unknown>
  } catch {
    return []
  }

  let notes: Record<string, unknown> = {}
  try {
    notes = (JSON.parse(written || '{}') ?? {}) as Record<string, unknown>
  } catch {
    // Without readable notes the extras are still taken.
  }

  const chosen: ChosenAddon[] = []
  for (const addon of activeAddons()) {
    const asked = Number(wanted[String(addon.id)])
    if (!Number.isInteger(asked) || asked < 1 || !addonFits(addon, typeId)) continue
    const qty = addon.multiple ? Math.min(asked, 10) : 1
    const said =
      addon.prompt && typeof notes[addon.id] === 'string' ? String(notes[addon.id]).trim().slice(0, 1000) : ''
    chosen.push({ name: addon.name, qty, amount: addonAmount(addon, base) * qty, ...(said ? { note: said } : {}) })
  }

  return chosen
}
