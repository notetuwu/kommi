import { Hono } from 'hono'
import { insertAttachments, insertCommission } from '../commissions/commissions'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { clientIp, type Row, siteUrl } from '../core/http'
import { overLimit, sha256 } from '../core/security'
import { firstName, getSettings, sendTemplate } from '../site/settings'
import { announceRequest, type PendingPayload } from './spam'
import { turnUsed } from './waitlist'

/** The link from the confirmation email: turns the waiting request into a real one. */
export const confirmApi = new Hono().post('/public/requests/confirm/:token', (c) => {
  if (overLimit(`confirm:${clientIp(c)}`, 30, 10 * MIN))
    return fail(429, 'Too many attempts. Please wait a few minutes.')

  const row = db.prepare('SELECT * FROM pending_requests WHERE token_hash = ?').get(sha256(c.req.param('token'))) as
    | Row
    | undefined
  if (!row) return fail(404, 'This confirmation link has expired or is not valid. Please send your request again.')
  // Opening the link a second time just leads to the same commission.
  if (row.confirmed_code) return c.json({ code: row.confirmed_code as string })

  const p = JSON.parse(row.payload) as PendingPayload
  const created = db.transaction(() => {
    const commission = insertCommission({
      clientName: p.clientName,
      clientContact: p.clientContact,
      typeName: p.typeName,
      title: p.title,
      description: p.description,
      refs: p.refs,
      status: 'requested',
      price: p.price,
      dueDate: null,
      requestIp: row.ip,
      addons: p.addons,
      terms: p.terms,
      answers: p.answers,
      shipping: p.shipping,
      flags: p.flags,
      licence: p.licence,
    })

    insertAttachments(commission.id, p.images)
    if (p.turn) turnUsed(p.turn)
    db.prepare("UPDATE pending_requests SET confirmed_code = ?, payload = '', size = 0 WHERE id = ?").run(
      commission.code,
      row.id,
    )

    return commission
  })()

  announceRequest(c, created.id, p)

  // Their address is now proven to be theirs, so the tracking link can safely go there.
  sendTemplate(p.clientContact, 'received', {
    name: firstName(p.clientName),
    title: p.title,
    link: `${siteUrl(c)}/track/${created.code}`,
    artist: getSettings().artistName,
  })

  return c.json({ code: created.code }, 201)
})
