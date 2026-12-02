import { EMAIL_BODY_MAX, EMAIL_SUBJECT_MAX, EMAIL_TEMPLATES, fillEmail, type EmailOverrides } from '../../shared/emails'
import { MIN } from '../config'
import { db } from '../db'
import { fail } from '../errors'
import { body, siteUrl, text, type Api, type Row } from '../http'
import { looksLikeEmail, mailEnabled, sendMailNow } from '../mail'
import { overLimit } from '../security'
import { emailOverrides, getSettings } from '../settings'

/** The wording of the emails clients get. */
export function emailRoutes(api: Api) {
  api.get('/admin/emails', (c) => c.json(emailOverrides()))

  api.put('/admin/emails', async (c) => {
    const data = await body(c)
    const next: EmailOverrides = {}
    for (const template of EMAIL_TEMPLATES) {
      const own = data[template.key]
      if (!own || typeof own !== 'object') continue
      const subject = text((own as Row).subject, EMAIL_SUBJECT_MAX)
      const mailBody = text((own as Row).body, EMAIL_BODY_MAX, true).replace(/\r\n?/g, '\n')
      // Only real changes are kept, so improved defaults still reach emails the artist never touched.
      if ((subject || mailBody) && (subject !== template.subject || mailBody !== template.body)) {
        next[template.key] = { subject: subject || template.subject, body: mailBody || template.body }
      }
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('emails', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(JSON.stringify(next))
    return c.json(next)
  })

  /** Sends one email text, filled with example values, so the artist can see what clients will get. */
  api.post('/admin/emails/test', async (c) => {
    if (!mailEnabled()) fail(400, 'Email is not set up on the server yet.')
    if (overLimit(`mail-test:${c.get('user').id}`, 10, 10 * MIN)) fail(429, 'That is a lot of test emails. Please wait a few minutes.')
    const data = await body(c)
    const template = EMAIL_TEMPLATES.find((t) => t.key === data.key)
    if (!template) fail(400, 'Unknown email.')
    const to = text(data.to, 160)
    if (!looksLikeEmail(to)) fail(400, 'Enter the email address the test should go to.')
    const example = {
      name: 'Alex',
      title: 'Portrait of Mochi',
      link: `${siteUrl(c)}/track/example`,
      artist: getSettings().artistName,
      message: 'The sketch is done - have a look and tell me what you think!',
      amount: '25.00 EUR',
      unsubscribe: `${siteUrl(c)}/waitlist/leave/example`,
    }
    const subject = text(data.subject, EMAIL_SUBJECT_MAX) || template!.subject
    const mailBody = text(data.body, EMAIL_BODY_MAX, true) || template!.body
    try {
      await sendMailNow(to, `[Test] ${fillEmail(subject, example)}`, fillEmail(mailBody, example))
    } catch (err) {
      console.error('[mail] test failed:', (err as Error).message)
      return fail(400, `The test email could not be sent: ${(err as Error).message}`)
    }
    return c.json({ ok: true })
  })
}
