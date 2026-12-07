import { Hono } from 'hono'
import { joinWaitlistSchema } from '../../shared/schemas/waitlist'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { clientIp, idParam } from '../core/http'
import { overLimit } from '../core/security'
import { validate } from '../core/validate'
import { mailEnabled } from '../mail/mail'
import { getSettings } from '../site/settings'
import { captchaSiteKey, checkCaptcha } from './captcha'
import { guardOn } from './guard'
import { availability } from './slots'
import { isBlocked } from './spam'
import { advanceWaitlist, entries, heldTurn, notifyWaitlist } from './waitlist'
import { confirmPlace, joinWaitlist } from './waitlist-join'

/** Joining and leaving the waitlist, and a slot held in the queue. No login needed. */
export const waitlistPublicApi = new Hono()
  .post('/public/waitlist', validate('json', joinWaitlistSchema), async (c) => {
    if (!mailEnabled()) return fail(404, 'Not found.')

    const ip = clientIp(c)
    if (overLimit(`waitlist:${ip}`, 5, 60 * MIN)) return fail(429, 'Too many attempts. Please try again later.')

    const settings = getSettings()
    const { email, website, captcha = '', typeId = null } = c.req.valid('json')
    if (typeId !== null) {
      const type = availability(settings).types.find((t) => t.id === typeId)
      if (!type) return fail(404, 'That commission type is not offered.')
      if (type.slotsLeft !== 0) return fail(400, 'There is room for this one right now: you can send a request.')
    }

    // As on the request form, the address is confirmed from the inbox where requests are.
    const confirm = settings.confirmRequests || guardOn(settings)

    // Honeypot, as on the request form, and blocked senders: answered like a success, and nothing is stored.
    // Someone blocked would otherwise hold up a slot in the queue that their request could never use.
    if (website || isBlocked(email, ip)) return c.json({ ok: true, place: 1, confirm }, 201)

    if (captchaSiteKey()) {
      const result = await checkCaptcha(captcha, ip)
      if (result === 'unreachable')
        return fail(503, 'The spam check could not be reached. Please try again in a moment.')

      if (result === 'failed') return fail(400, 'The spam check did not pass. Please try it again.')
    }

    // Where they stand is only said once the address is theirs for certain: on the page the email leads to.
    const place = joinWaitlist(c, email, typeId, confirm)

    return c.json({ ok: true, place: confirm ? 0 : place, confirm }, 201)
  })

  .post('/public/waitlist/confirm/:token', (c) => {
    if (overLimit(`waitlist-confirm:${clientIp(c)}`, 30, 10 * MIN))
      return fail(429, 'Too many attempts. Please wait a few minutes.')

    const place = confirmPlace(c, c.req.param('token'))
    if (!place) return fail(404, 'This link has expired or is not valid. Please join the waitlist again.')

    return c.json(place)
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

  /** Ends a held slot early, such as for an address that looks made up: it goes to the next in line. */
  .post('/admin/waitlist/:id/pass', (c) => {
    db.prepare('DELETE FROM waitlist WHERE id = ? AND turn_until IS NOT NULL').run(idParam(c))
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
