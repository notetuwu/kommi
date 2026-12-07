// Getting onto the waitlist: joining, and confirming the address from the inbox.
import type { Context } from 'hono'
import { db } from '../core/db'
import { clientIp, now, type Row } from '../core/http'
import { hit, isLimited, newToken } from '../core/security'
import { advanceWaitlist, sendConfirm } from './waitlist'

const MAX_ENTRIES = 5000
const DAY = 24 * 60 * 60 * 1000

/** How many confirmed places wait for the same thing, up to and including this one: where it stands in line. */
const placeOf = (row: Row): number =>
  (
    db
      .prepare('SELECT COUNT(*) AS n FROM waitlist WHERE confirmed = 1 AND IFNULL(type_id, 0) = ? AND id <= ?')
      .get(row.type_id ?? 0, row.id) as Row
  ).n as number

/**
 * Puts an address on the list for a type (null: the whole site). With `confirm`, the place only counts
 * once the link in the email we send is opened. Returns where a newcomer would stand, the same for an
 * address that was on the list already, so the answer tells nobody who else is on it.
 */
export function joinWaitlist(c: Context, email: string, typeId: number | null, confirm: boolean): number {
  const count = (db.prepare('SELECT COUNT(*) AS n FROM waitlist').get() as Row).n as number
  if (count < MAX_ENTRIES)
    db.prepare(
      'INSERT OR IGNORE INTO waitlist (email, token, type_id, created_at, ip, confirmed) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(email, newToken(), typeId, now(), clientIp(c), confirm ? 0 : 1)

  const row = db.prepare('SELECT * FROM waitlist WHERE email = ? AND IFNULL(type_id, 0) = ?').get(email, typeId ?? 0) as
    | Row
    | undefined

  // A few confirmation emails per address per day, so the form cannot be used to flood someone's inbox.
  if (row && !row.confirmed && !isLimited(`waitlist-to:${email}`, 3)) {
    hit(`waitlist-to:${email}`, DAY)
    sendConfirm(c, row)
  }

  const waiting = db
    .prepare('SELECT COUNT(*) AS n FROM waitlist WHERE confirmed = 1 AND IFNULL(type_id, 0) = ?')
    .get(typeId ?? 0) as Row

  return (waiting.n as number) + (row?.confirmed ? 0 : 1)
}

/** The link from the confirmation email: the place now counts. Null when the link is not (or no longer) valid. */
export function confirmPlace(c: Context, token: string): { typeName: string; place: number } | null {
  const row = db
    .prepare(
      `SELECT w.*, t.name AS type_name
       FROM waitlist w LEFT JOIN commission_types t ON t.id = w.type_id
       WHERE w.token = ?`,
    )
    .get(token) as Row | undefined
  if (!row) return null

  db.prepare('UPDATE waitlist SET confirmed = 1 WHERE id = ?').run(row.id)
  // There may be room for them right away.
  advanceWaitlist(c)

  return { typeName: row.type_name ?? '', place: placeOf(row) }
}
