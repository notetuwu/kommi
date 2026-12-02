import { Hono } from 'hono'
import { EMAIL_TEMPLATES, type EmailOverrides, fillEmail } from '../../shared/emails'
import { emailTextsSchema, testEmailSchema } from '../../shared/schemas/emails'
import { MIN } from '../config'
import { db } from '../db'
import { fail } from '../errors'
import { type AdminEnv, siteUrl } from '../http'
import { looksLikeEmail, mailEnabled, sendMailNow } from '../mail'
import { overLimit } from '../security'
import { emailOverrides, getSettings } from '../settings'
import { validate } from '../validate'

/** The wording of the emails clients get. */
export const emailApi = new Hono<AdminEnv>()
  .get('/admin/emails', (c) => c.json(emailOverrides()))

  .put('/admin/emails', validate('json', emailTextsSchema), (c) => {
    const data = c.req.valid('json')
    const next: EmailOverrides = {}
    for (const template of EMAIL_TEMPLATES) {
      const own = data[template.key]
      if (!own) continue
      const subject = own.subject
      const mailBody = own.body.replace(/\r\n?/g, '\n')
      // Only real changes are kept, so improved defaults still reach emails the artist never touched.
      if ((subject || mailBody) && (subject !== template.subject || mailBody !== template.body)) {
        next[template.key] = { subject: subject || template.subject, body: mailBody || template.body }
      }
    }
    db.prepare(
      "INSERT INTO settings (key, value) VALUES ('emails', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    ).run(JSON.stringify(next))
    return c.json(next)
  })

  /** Sends one email text, filled with example values, so the artist can see what clients will get. */
  .post('/admin/emails/test', validate('json', testEmailSchema), async (c) => {
    if (!mailEnabled()) return fail(400, 'Email is not set up on the server yet.')
    if (overLimit(`mail-test:${c.get('user').id}`, 10, 10 * MIN))
      return fail(429, 'That is a lot of test emails. Please wait a few minutes.')
    const data = c.req.valid('json')
    const template = EMAIL_TEMPLATES.find((t) => t.key === data.key)
    if (!template) return fail(400, 'Unknown email.')
    if (!looksLikeEmail(data.to)) return fail(400, 'Enter the email address the test should go to.')
    const example = {
      name: 'Alex',
      title: 'Portrait of Mochi',
      link: `${siteUrl(c)}/track/example`,
      artist: getSettings().artistName,
      message: 'The sketch is done - have a look and tell me what you think!',
      amount: '25.00 EUR',
      unsubscribe: `${siteUrl(c)}/waitlist/leave/example`,
    }
    const subject = data.subject || template.subject
    const mailBody = data.body || template.body
    try {
      await sendMailNow(data.to, `[Test] ${fillEmail(subject, example)}`, fillEmail(mailBody, example))
    } catch (err) {
      console.error('[mail] test failed:', (err as Error).message)
      return fail(400, `The test email could not be sent: ${(err as Error).message}`)
    }
    return c.json({ ok: true })
  })
