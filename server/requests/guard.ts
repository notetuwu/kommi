// The guard: when requests pour in, far more than an artist ever gets, the site protects itself for a few
// hours. Requests then have to be confirmed by email, and take no slot until they are accepted. Only with
// SiteSettings.autoGuard switched on.
import type { Context } from 'hono'
import type { SiteSettings } from '../../shared/types'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { now, type Row, siteUrl } from '../core/http'
import { tellArtist } from '../mail/notify'

/** This many requests within an hour set the guard off. */
const BURST = 10
/** How long it stays on after the last such hour. */
const HOLD = 6 * 60 * MIN

/** Until when the guard is on; null when it is not. */
export function guardUntil(settings: SiteSettings): string | null {
  if (!settings.autoGuard) return null

  const row = db.prepare("SELECT value FROM settings WHERE key = 'guard'").get() as Row | undefined
  const until = row ? String(row.value) : ''

  return until > now() ? until : null
}

export const guardOn = (settings: SiteSettings) => guardUntil(settings) !== null

function arrivedLastHour(): number {
  const from = new Date(Date.now() - 60 * MIN).toISOString()
  const arrived = db
    .prepare('SELECT COUNT(*) AS n FROM commissions WHERE request_ip IS NOT NULL AND created_at > ?')
    .get(from) as Row
  const waiting = db.prepare('SELECT COUNT(*) AS n FROM pending_requests WHERE created_at > ?').get(from) as Row

  return (arrived.n as number) + (waiting.n as number)
}

/** Called for every request that came in: sets the guard off, or keeps it on, while they keep pouring in. */
export function noteArrival(c: Context, settings: SiteSettings) {
  if (!settings.autoGuard || arrivedLastHour() < BURST) return

  const wasOn = guardOn(settings)
  db.prepare(
    "INSERT INTO settings (key, value) VALUES ('guard', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
  ).run(new Date(Date.now() + HOLD).toISOString())

  if (!wasOn)
    tellArtist(
      'Many requests at once: your site is protecting itself',
      `More than ${BURST} requests arrived within an hour. For the next six hours, requests have to be confirmed by email and take no slot until you accept them. Have a look at the new requests: those that look suspicious are marked, and you can delete and block them in one go.`,
      `${siteUrl(c)}/admin/commissions`,
    )
}
