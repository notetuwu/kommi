import { Hono } from 'hono'
import { joinWaitlistSchema } from '../../shared/schemas/waitlist'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { clientIp, idParam, now, type Row } from '../core/http'
import { newToken, overLimit } from '../core/security'
import { validate } from '../core/validate'
import { mailEnabled } from '../mail/mail'
import { getSettings } from '../site/settings'
import { availability } from './slots'
import { isBlocked } from './spam'
import { advanceWaitlist, entries, heldTurn, notifyWaitlist } from './waitlist'

const MAX_ENTRIES = 5000

/** Joining and leaving the waitlist, and a slot held in the queue. No login needed. */
export const waitlistPublicApi = new Hono()
  .post('/public/waitlist', validate('json', joinWaitlistSchema), (c) => {
    if (!mailEnabled()) return fail(404, 'Not found.')

    if (overLimit(`waitlist:${clientIp(c)}`, 5, 60 * MIN))
      return fail(429, 'Too many attempts. Please try again later.')

    const { email, website, typeId = null } = c.req.valid('json')
    if (typeId !== null) {
      const type = availability(getSettings()).types.find((t) => t.id === typeId)
      if (!type) return fail(404, 'That commission type is not offered.')
      if (type.slotsLeft !== 0) return fail(400, 'There is room for this one right now: you can send a request.')
    }

    // Honeypot, as on the request form, and blocked senders: answered like a success, and nothing is stored.
    // Someone blocked would otherwise hold up a slot in the queue that their request could never use.
    if (website || isBlocked(email, clientIp(c))) return c.json({ ok: true, place: 1 }, 201)
    const count = (db.prepare('SELECT COUNT(*) AS n FROM waitlist').get() as Row).n as number
    if (count < MAX_ENTRIES)
      db.prepare('INSERT OR IGNORE INTO waitlist (email, token, type_id, created_at) VALUES (?, ?, ?, ?)').run(
        email,
        newToken(),
        typeId,
        now(),
      )

    // How many wait for the same, which is where a newcomer stands. The same answer whether or not the
    // address was on the list already, so it tells nobody who else is on it.
    const place = (
      db.prepare('SELECT COUNT(*) AS n FROM waitlist WHERE IFNULL(type_id, 0) = ?').get(typeId ?? 0) as Row
    ).n as number

    return c.json({ ok: true, place }, 201)
  })

  .get('/public/waitlist/turn/:token', (c) => {
    const turn = heldTurn(c.req.param('token'))
    if (!turn) return fail(404, 'This slot is no longer held. It went to the next person in line.')

    return c.json({ typeId: turn.typeId, until: turn.until })
  })

  .post('/public/waitlist/leave/:token', (c) => {
    if (overLimit(`waitlist-leave:${clientIp(c)}`, 30, 10 * MIN))
      return fail(429, 'Too many attempts. Please wait a few minutes.')

    db.prepare('DELETE FROM waitlist WHERE token = ?').run(c.req.param('token'))
    // A slot that was held for them goes to the next in line.
    advanceWaitlist(c)

    return c.json({ ok: true })
  })

/** The artist's view of the waitlist. */
export const waitlistAdminApi = new Hono()
  .get('/admin/waitlist', (c) => c.json(entries()))
  .delete('/admin/waitlist/:id', (c) => {
    db.prepare('DELETE FROM waitlist WHERE id = ?').run(idParam(c))
    advanceWaitlist(c)

    return c.json(entries())
  })

  .post('/admin/waitlist/notify', (c) => {
    if (!mailEnabled()) return fail(400, 'Email is not set up yet, so the waitlist cannot be emailed.')
    if (!entries().length) return fail(400, 'Nobody is on the waitlist yet.')

    if (overLimit('waitlist-notify', 1, 10 * MIN))
      return fail(429, 'The waitlist was emailed a moment ago. Please wait ten minutes before sending again.')

    return c.json({ sent: notifyWaitlist(c), entries: entries() })
  })
