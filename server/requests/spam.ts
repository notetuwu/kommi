import type { Context } from 'hono'
import type { Answer, Block, ChosenAddon, Flag } from '../../shared/types'
import { normContact } from '../commissions/clients'
import type { StoredReference } from '../commissions/commissions'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { now, type Row, siteUrl } from '../core/http'
import { newToken, sha256 } from '../core/security'
import { removeImage } from '../files/images'
import { tellArtist } from '../mail/notify'

export const mapBlock = (r: Row): Block => ({
  id: r.id,
  kind: r.kind === 'ip' ? 'ip' : 'contact',
  value: r.value,
  createdAt: r.created_at,
})

export const allBlocks = () =>
  db
    .prepare('SELECT * FROM blocks ORDER BY id DESC')
    .all()
    .map((r) => mapBlock(r as Row))

export const addBlock = (kind: Block['kind'], value: string) =>
  db.prepare('INSERT OR IGNORE INTO blocks (kind, value, created_at) VALUES (?, ?, ?)').run(kind, value, now())

/** True when requests from this contact or network address are to be dropped. */
export function isBlocked(contact: string, ip: string): boolean {
  const key = normContact(contact)
  return !!db
    .prepare(
      "SELECT 1 FROM blocks WHERE (kind = 'contact' AND value = ? AND value != '') OR (kind = 'ip' AND value = ? AND value != '')",
    )
    .get(key, ip)
}

/** Blocks whoever sent this commission: their contact, and the address the request came from if still known. */
export function blockSender(row: Row) {
  const key = normContact(String(row.client_contact ?? ''))
  if (key) addBlock('contact', key)
  if (row.request_ip) addBlock('ip', row.request_ip)
}

/** Unconfirmed requests are thrown away after this long. */
export const PENDING_HOURS = 48
/** How long the address a request came from is kept, so its sender can still be blocked. */
export const KEEP_IP_DAYS = 30

export interface PendingPayload {
  clientName: string
  clientContact: string
  typeName: string
  price: number | null
  title: string
  description: string
  refs: string
  images: StoredReference[]
  /** Missing on requests that were waiting when these were introduced. */
  addons?: ChosenAddon[]
  terms?: { text: string; acceptedAt: string } | null
  answers?: Answer[]
  /** Where it ships to and what shipping costs, for a type that ships a physical item. */
  shipping?: { address: string; fee: number }
  /** The slot held for them in the waitlist queue, given up once the request is confirmed. */
  turn?: string
  /** Why it looked suspicious when it was sent. */
  flags?: Flag[]
  /** The usage rights the client chose, as they read then. */
  licence?: { name: string; body: string } | null
}

function cleanUpSpamData() {
  try {
    const stale = db
      .prepare('SELECT id, payload FROM pending_requests WHERE created_at < ?')
      .all(new Date(Date.now() - PENDING_HOURS * 60 * MIN).toISOString()) as Row[]

    for (const row of stale) {
      // Confirmed requests have handed their images over to the commission; only abandoned ones still own files.
      if (row.payload) {
        try {
          for (const image of (JSON.parse(row.payload) as PendingPayload).images)
            removeImage('refs', image.key, image.ext)
        } catch {
          // Nothing to remove for a row that cannot be read.
        }
      }

      db.prepare('DELETE FROM pending_requests WHERE id = ?').run(row.id)
    }

    db.prepare('UPDATE commissions SET request_ip = NULL WHERE request_ip IS NOT NULL AND created_at < ?').run(
      new Date(Date.now() - KEEP_IP_DAYS * 24 * 60 * MIN).toISOString(),
    )
  } catch (err) {
    console.error('[cleanup]', err)
  }
}

/** Clears out abandoned requests and old network addresses, now and then every hour. */
export function startSpamCleanup() {
  cleanUpSpamData()
  setInterval(cleanUpSpamData, 60 * MIN).unref()
}

/** Tells the artist about a request that has (been confirmed and) arrived. */
export function announceRequest(
  c: Context,
  id: number,
  p: Pick<
    PendingPayload,
    'clientName' | 'clientContact' | 'title' | 'description' | 'images' | 'addons' | 'answers' | 'shipping'
  >,
) {
  const extras = p.addons?.length
    ? `\n\nExtras: ${p.addons.map((a) => (a.qty > 1 ? `${a.qty} x ${a.name}` : a.name)).join(', ')}`
    : ''
  const answers = p.answers?.length ? `\n\n${p.answers.map((a) => `${a.question}\n${a.answer}`).join('\n\n')}` : ''
  const ships = p.shipping ? `\n\nShips to:\n${p.shipping.address}` : ''
  tellArtist(
    `New commission request from ${p.clientName}`,
    `${p.clientName} (${p.clientContact}) asked for: ${p.title}\n\n${p.description}${answers}${extras}${ships}\n\n${p.images.length} reference image(s) attached.`,
    `${siteUrl(c)}/admin/c/${id}`,
  )
}

/** Keeps a request until its sender confirms it from their inbox. Returns the token for the link. */
export function storePending(payload: PendingPayload, contactKey: string, ip: string): string {
  const token = newToken()
  try {
    db.prepare(
      'INSERT INTO pending_requests (token_hash, contact, ip, payload, size, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(
      sha256(token),
      contactKey,
      ip,
      JSON.stringify(payload),
      payload.images.reduce((sum, image) => sum + image.size, 0),
      now(),
    )
  } catch (err) {
    for (const image of payload.images) removeImage('refs', image.key, image.ext)
    throw err
  }

  return token
}
