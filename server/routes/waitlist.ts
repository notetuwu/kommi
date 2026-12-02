import { type Context, Hono } from 'hono'
import { fillEmail } from '../../shared/emails'
import { joinWaitlistSchema } from '../../shared/schemas/waitlist'
import type { WaitlistEntry } from '../../shared/types'
import { MIN } from '../config'
import { db } from '../db'
import { fail } from '../errors'
import { clientIp, idParam, now, type Row, siteUrl } from '../http'
import { mailEnabled, sendWith } from '../mail'
import { emailConfig } from '../secrets'
import { newToken, overLimit } from '../security'
import { emailText, getSettings } from '../settings'
import { validate } from '../validate'

const MAX_ENTRIES = 5000

const entries = (): WaitlistEntry[] =>
  (db.prepare('SELECT * FROM waitlist ORDER BY id DESC').all() as Row[]).map((r) => ({
    id: r.id,
    email: r.email,
    createdAt: r.created_at,
    notifiedAt: r.notified_at,
  }))

/**
 * Emails everyone on the waitlist that commissions are open. They are sent one after the other in the
 * background, so a long list neither holds up the request nor trips the mail service's limits.
 * Returns how many are being sent.
 */
export function notifyWaitlist(c: Context): number {
  const config = emailConfig()
  if (!config) return 0
  const rows = db.prepare('SELECT * FROM waitlist ORDER BY id').all() as Row[]
  if (!rows.length) return 0
  const { subject, body: template } = emailText('waitlist')
  const base = siteUrl(c)
  const artist = getSettings().artistName
  db.prepare('UPDATE waitlist SET notified_at = ?').run(now())

  void (async () => {
    for (const row of rows) {
      const unsubscribe = `${base}/waitlist/leave/${row.token}`
      const values = { name: '', title: '', link: base, artist, unsubscribe }
      let mail = fillEmail(template, values)
      // The way out is in every one of these emails, even if the artist's own text left it out.
      if (!mail.includes(unsubscribe)) mail += `\n\nTo leave the waitlist: ${unsubscribe}`
      await sendWith(config, row.email, fillEmail(subject, values), mail).catch((err: Error) =>
        console.error(`[mail] waitlist email failed: ${err.message}`),
      )
    }
  })()
  return rows.length
}

/** Joining and leaving the waitlist. No login needed. */
export const waitlistPublicApi = new Hono()
  .post('/public/waitlist', validate('json', joinWaitlistSchema), (c) => {
    if (!mailEnabled()) return fail(404, 'Not found.')
    if (overLimit(`waitlist:${clientIp(c)}`, 5, 60 * MIN))
      return fail(429, 'Too many attempts. Please try again later.')
    const { email, website } = c.req.valid('json')
    // Honeypot, as on the request form: answered like a success, and nothing is stored.
    if (website) return c.json({ ok: true }, 201)
    const count = (db.prepare('SELECT COUNT(*) AS n FROM waitlist').get() as Row).n as number
    if (count < MAX_ENTRIES)
      db.prepare('INSERT OR IGNORE INTO waitlist (email, token, created_at) VALUES (?, ?, ?)').run(
        email,
        newToken(),
        now(),
      )
    // The same answer whether or not the address was already on the list.
    return c.json({ ok: true }, 201)
  })
  .post('/public/waitlist/leave/:token', (c) => {
    if (overLimit(`waitlist-leave:${clientIp(c)}`, 30, 10 * MIN))
      return fail(429, 'Too many attempts. Please wait a few minutes.')
    db.prepare('DELETE FROM waitlist WHERE token = ?').run(c.req.param('token'))
    return c.json({ ok: true })
  })

/** The artist's view of the waitlist. */
export const waitlistAdminApi = new Hono()
  .get('/admin/waitlist', (c) => c.json(entries()))
  .delete('/admin/waitlist/:id', (c) => {
    db.prepare('DELETE FROM waitlist WHERE id = ?').run(idParam(c))
    return c.json(entries())
  })
  .post('/admin/waitlist/notify', (c) => {
    if (!mailEnabled()) return fail(400, 'Email is not set up yet, so the waitlist cannot be emailed.')
    if (!entries().length) return fail(400, 'Nobody is on the waitlist yet.')
    if (overLimit('waitlist-notify', 1, 10 * MIN))
      return fail(429, 'The waitlist was emailed a moment ago. Please wait ten minutes before sending again.')
    return c.json({ sent: notifyWaitlist(c), entries: entries() })
  })
