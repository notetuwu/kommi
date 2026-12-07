// The waitlist: people who want to hear when there is room, for the whole site or for one type. When a slot
// frees up, everyone waiting for it is told at once (first come, first served), or the first in line gets
// it held for them for a while, then the next (queue). See SiteSettings.waitlistMode.
import type { Context } from 'hono'
import type { EmailKey } from '../../shared/emails'
import type { WaitlistEntry } from '../../shared/types'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { now, type Row, siteUrl } from '../core/http'
import { emailConfig } from '../core/secrets'
import { renderEmail } from '../mail/email-html'
import { sendWith } from '../mail/mail'
import { emailText, getSettings } from '../site/settings'
import { takesRequests } from './away'
import { availability } from './slots'
import { waitlistFlags } from './suspicion'

/** Everyone waiting, in the order they joined. */
export function entries(): WaitlistEntry[] {
  const rows = db
    .prepare(
      `SELECT w.*, t.name AS type_name
       FROM waitlist w LEFT JOIN commission_types t ON t.id = w.type_id
       ORDER BY w.id`,
    )
    .all() as Row[]
  const flags = waitlistFlags(rows)

  return rows.map((r) => ({
    id: r.id,
    email: r.email,
    typeId: r.type_id ?? null,
    typeName: r.type_name ?? '',
    createdAt: r.created_at,
    notifiedAt: r.notified_at,
    turnUntil: r.turn_until && r.turn_until > now() ? r.turn_until : null,
    confirmed: !!r.confirmed,
    flags: flags.get(r.id) ?? [],
  }))
}

/** The site's address for the links in emails sent without a visitor asking: remembered from the last one. */
let knownBase = ''

/** How a held slot's end reads in an email, such as "Tuesday 9 December, 18:00". */
const readable = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })

/** Emails these people one after the other in the background, so a long list never trips the mail service. */
function sendAll(rows: Row[], key: EmailKey, values: (row: Row) => Record<string, string>) {
  const config = emailConfig()
  if (!config || !rows.length || !knownBase) return 0
  const wording = emailText(key)
  const artist = getSettings().artistName
  void (async () => {
    for (const row of rows) {
      const unsubscribe = `${knownBase}/waitlist/leave/${row.token}`
      const mail = renderEmail(wording, { name: '', title: '', link: knownBase, artist, unsubscribe, ...values(row) })
      await sendWith(config, row.email, mail).catch((err: Error) =>
        console.error(`[mail] waitlist email failed: ${err.message}`),
      )
    }
  })()

  return rows.length
}

/** How long the link for confirming a place on the waitlist works. */
const UNCONFIRMED_HOURS = 48

/** Asks someone who just joined to confirm their address: they are only in line once they open the link. */
export function sendConfirm(c: Context, row: Row) {
  knownBase = siteUrl(c)
  sendAll([row], 'waitlist_confirm', () => ({ link: `${knownBase}/waitlist/confirm/${row.token}` }))
}

/**
 * Commissions are open again: everyone waiting for the whole site is told. Those waiting for one type are
 * told too with first come, first served; in the queue they get their turns as slots free up.
 */
export function notifyWaitlist(c: Context): number {
  knownBase = siteUrl(c)
  const queue = getSettings().waitlistMode === 'queue'
  const rows = db
    .prepare(
      `SELECT * FROM waitlist WHERE confirmed = 1 AND turn_until IS NULL ${queue ? 'AND type_id IS NULL' : ''} ORDER BY id`,
    )
    .all() as Row[]
  const sent = sendAll(rows, 'waitlist', () => ({}))
  if (sent) {
    db.prepare('UPDATE waitlist SET notified_at = ? WHERE type_id IS NULL AND confirmed = 1').run(now())
    // Waiting for one type is a single alert: once told, they are off that list.
    if (!queue) db.prepare('DELETE FROM waitlist WHERE type_id IS NOT NULL AND confirmed = 1').run()
  }

  advanceWaitlist(c)

  return sent
}

/** Someone's place in the queue while a slot is held for them, from the link in their email. */
export function heldTurn(token: string): { id: number; typeId: number | null; until: string } | null {
  const row = db.prepare('SELECT * FROM waitlist WHERE token = ? AND turn_until > ?').get(token, now()) as
    | Row
    | undefined
  return row ? { id: row.id, typeId: row.type_id ?? null, until: row.turn_until } : null
}

/** Their held slot became their request: they are off the list. */
export const turnUsed = (token: string) => db.prepare('DELETE FROM waitlist WHERE token = ?').run(token)

/**
 * Hands out what has freed up: held slots whose time ran out go to the next in line, and free slots go to
 * whoever waits for them. Called after anything that can free a slot, and every few minutes.
 */
export function advanceWaitlist(c?: Context) {
  if (c) knownBase = siteUrl(c)
  const stamp = now()

  db.prepare('DELETE FROM waitlist WHERE turn_until IS NOT NULL AND turn_until <= ?').run(stamp)
  // A place that was never confirmed from the inbox is given up after two days.
  db.prepare('DELETE FROM waitlist WHERE confirmed = 0 AND created_at < ?').run(
    new Date(Date.now() - UNCONFIRMED_HOURS * 60 * MIN).toISOString(),
  )
  const settings = getSettings()
  if (!emailConfig() || !knownBase || !takesRequests(settings)) return
  const { types, slotsLeft, full } = availability(settings)
  const queue = settings.waitlistMode === 'queue'
  const until = new Date(Date.now() + settings.turnHours * 60 * MIN).toISOString()
  const waiting = db
    .prepare('SELECT * FROM waitlist WHERE confirmed = 1 AND turn_until IS NULL ORDER BY id')
    .all() as Row[]
  const giveTurns = (rows: Row[], typeName: string) => {
    const hold = db.prepare('UPDATE waitlist SET turn_until = ?, notified_at = ? WHERE id = ?')
    for (const row of rows) hold.run(until, stamp, row.id)

    sendAll(rows, 'waitlist_turn', (row) => ({
      type: typeName,
      until: readable(until),
      link: `${knownBase}/request?${row.type_id ? `type=${row.type_id}&` : ''}turn=${row.token}`,
    }))
  }

  let room = slotsLeft ?? Number.POSITIVE_INFINITY

  for (const type of types) {
    const line = waiting.filter((row) => row.type_id === type.id)
    const free = Math.min(type.slotsLeft ?? Number.POSITIVE_INFINITY, room)
    if (!line.length || free <= 0) continue

    if (queue) {
      const next = line.slice(0, free)
      giveTurns(next, type.name)
      room -= next.length
    } else {
      sendAll(line, 'waitlist_slot', (row) => ({ type: type.name, link: `${knownBase}/request?type=${row.type_id}` }))
      db.prepare(`DELETE FROM waitlist WHERE id IN (${line.map(() => '?').join(',')})`).run(...line.map((r) => r.id))
    }
  }

  // Those waiting for any type hear once the site as a whole has room again, unless the artist emails them.
  if (full || room <= 0 || !settings.waitlistAuto) return
  const anyType = waiting.filter((row) => row.type_id === null)
  if (queue && settings.slots > 0) giveTurns(anyType.slice(0, room), 'any type')
  else {
    const fresh = anyType.filter((row) => !row.notified_at)
    if (sendAll(fresh, 'waitlist', () => ({})))
      db.prepare(`UPDATE waitlist SET notified_at = ? WHERE id IN (${fresh.map(() => '?').join(',')})`).run(
        stamp,
        ...fresh.map((r) => r.id),
      )
  }
}

/** Turns that run out are passed on even while nobody visits the site. */
export function startWaitlistTimer() {
  setInterval(() => advanceWaitlist(), 5 * MIN).unref()
}
