// What makes a request or a place on the waitlist look suspicious. Nothing here refuses anybody, with one
// exception: a form sent within a breath of opening it was not filled in by a person.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Flag } from '../../shared/types'
import { normContact } from '../commissions/clients'
import { db } from '../core/db'
import type { Row } from '../core/http'

/** Mail services that hand out addresses for a few minutes. Not complete; it only has to catch the common ones. */
const THROWAWAY = new Set(
  `mailinator.com guerrillamail.com guerrillamail.net sharklasers.com grr.la 10minutemail.com 10minutemail.net
  temp-mail.org tempmail.com tempmail.net tempmailo.com tempail.com throwawaymail.com yopmail.com yopmail.fr
  trashmail.com trashmail.de getnada.com nada.email dispostable.com maildrop.cc mailnesia.com mintemail.com
  fakeinbox.com emailondeck.com moakt.com mohmal.com tmpmail.org tmpmail.net burnermail.io spamgourmet.com
  mytemp.email discard.email mailcatch.com inboxkitten.com temp-mail.io tempr.email wegwerfmail.de
  einrot.com muellmail.com spam4.me mail-temp.com luxusmail.org byom.de`.split(/\s+/),
)

export const isThrowaway = (email: string) => THROWAWAY.has(email.trim().toLowerCase().split('@').pop() ?? '')

// ---- How long the form was open ------------------------------------------------------------------

/** Signs the stamps of this run of the server. After a restart, forms that were open count as unknown. */
const KEY = randomBytes(32)
const sign = (time: string) => createHmac('sha256', KEY).update(time).digest('base64url')

/** A stamp for a form opened at `time`. The tests use it to send requests as if from a form open for a while. */
export const stampAt = (time: number): string => `${time}.${sign(String(time))}`

/** Handed to the browser with the site's data; it comes back with the request. */
export const newStamp = (): string => stampAt(Date.now())

/** A form sent sooner than this after it was opened is dropped; no person reads and fills it that fast. */
const TOO_FAST = 3_000
/** Sooner than this is possible for a person, but worth a second look. */
const QUICK = 10_000

/** The seconds between opening the form and sending it; null when the stamp is missing or not ours. */
function openFor(stamp: string | undefined): number | null {
  const [time, signature] = (stamp ?? '').split('.')
  if (!time || !signature) return null

  const expected = Buffer.from(sign(time))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null

  return Date.now() - Number(time)
}

// ---- Requests --------------------------------------------------------------------------------------

const DAY = 24 * 60 * 60 * 1000
const since = (ms: number) => new Date(Date.now() - ms).toISOString()

/** How many requests came from this network address in the last day, confirmed or still waiting to be. */
function fromSameNetwork(ip: string): number {
  if (!ip || ip === 'unknown') return 0

  const arrived = db
    .prepare('SELECT COUNT(*) AS n FROM commissions WHERE request_ip = ? AND created_at > ?')
    .get(ip, since(DAY)) as Row
  const waiting = db
    .prepare("SELECT COUNT(*) AS n FROM pending_requests WHERE ip = ? AND payload != '' AND created_at > ?")
    .get(ip, since(DAY)) as Row

  return (arrived.n as number) + (waiting.n as number)
}

const sameText = (description: string) =>
  db
    .prepare('SELECT 1 FROM commissions WHERE description = ? AND request_ip IS NOT NULL AND created_at > ?')
    .get(description, since(30 * DAY))

interface Arrival {
  contact: string
  description: string
  ip: string
  stamp: string | undefined
}

/**
 * Looks a request over as it arrives. `drop` is for the one thing that is certain (sent faster than a
 * person can); everything else comes back as flags for the artist to judge.
 */
export function inspectRequest({ contact, description, ip, stamp }: Arrival): { drop: boolean; flags: Flag[] } {
  const open = openFor(stamp)
  if (open !== null && open < TOO_FAST) return { drop: true, flags: [] }

  const flags: Flag[] = []
  if (open === null) flags.push('direct')
  else if (open < QUICK) flags.push('fast')

  if (fromSameNetwork(ip) >= 2) flags.push('network')
  if (isThrowaway(contact)) flags.push('throwaway')
  if ((description.match(/https?:\/\/|www\./gi) ?? []).length >= 2) flags.push('links')
  if (description.length >= 20 && sameText(description)) flags.push('copy')

  return { drop: false, flags }
}

/** How many unanswered requests this person has, by contact or by network: for the limit per person. */
export function openRequests(contact: string, ip: string): number {
  const key = normContact(contact)
  const asked = db
    .prepare(
      "SELECT COUNT(*) AS n FROM commissions WHERE status = 'requested' AND (LOWER(TRIM(client_contact)) = ? OR request_ip = ?)",
    )
    .get(key, ip) as Row
  const waiting = db
    .prepare("SELECT COUNT(*) AS n FROM pending_requests WHERE payload != '' AND (contact = ? OR ip = ?)")
    .get(key, ip) as Row

  return (asked.n as number) + (waiting.n as number)
}

// ---- The waitlist ----------------------------------------------------------------------------------

/** Flags for the places on the waitlist, worked out when the artist looks at the list. */
export function waitlistFlags(rows: Row[]): Map<number, Flag[]> {
  const perNetwork = new Map<string, number>()
  for (const row of rows) if (row.ip) perNetwork.set(row.ip, (perNetwork.get(row.ip) ?? 0) + 1)

  return new Map(
    rows.map((row) => {
      const flags: Flag[] = []
      if (row.ip && (perNetwork.get(row.ip) ?? 0) >= 3) flags.push('network')
      if (isThrowaway(row.email)) flags.push('throwaway')

      return [row.id as number, flags]
    }),
  )
}
