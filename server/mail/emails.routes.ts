import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { Hono } from 'hono'
import { asHtml } from '../../shared/email-html'
import { EMAIL_TEMPLATES, type EmailOverrides } from '../../shared/emails'
import { emailTextsSchema, testEmailSchema } from '../../shared/schemas/emails'
import { imagesSchema } from '../../shared/schemas/request'
import { STATUSES, type Status, stageLabel } from '../../shared/types'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { type AdminEnv, readUpload, siteUrl } from '../core/http'
import { overLimit } from '../core/security'
import { takesUpload, validate } from '../core/validate'
import { withUploadSlot } from '../files/images'
import { emailOverrides, getSettings } from '../site/settings'
import { cleanHtml, renderEmail } from './email-html'
import { emailImagePath, storeEmailImage } from './email-images'
import { looksLikeEmail, mailEnabled, sendMailNow } from './mail'

/** For a test email about a stage: that stage as the first process names it. */
const exampleStage = (key: string) => {
  const status = key.replace(/^status_/, '') as Status
  return stageLabel(STATUSES.includes(status) ? status : 'sketch', getSettings().processes[0].steps)
}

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
      const standard = asHtml(template.body)
      const mailBody = cleanHtml(own.body)
      // Only real changes are kept, so improved defaults still reach emails the artist never touched.
      if ((subject || mailBody) && (subject !== template.subject || mailBody !== standard)) {
        next[template.key] = { subject: subject || template.subject, body: mailBody || standard }
      }
    }

    db.prepare(
      "INSERT INTO settings (key, value) VALUES ('emails', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    ).run(JSON.stringify(next))

    return c.json(next)
  })

  /** A picture to put into an email. */
  .post('/admin/email-images', takesUpload(imagesSchema), async (c) =>
    withUploadSlot(async () => {
      const { files } = await readUpload(c)
      if (!files.length) return fail(400, 'Choose an image.')

      return c.json(await storeEmailImage(files[0]), 201)
    }),
  )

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
      extra: 'Extra character',
      from: '1 August 2027',
      to: '14 August 2027',
      due: 'Your commission is now expected on 28 August 2027.',
      stage: exampleStage(data.key),
      ...(data.key === 'waitlist' ? { unsubscribe: `${siteUrl(c)}/waitlist/leave/example` } : {}),
    }

    const mail = renderEmail(
      { subject: data.subject || template.subject, body: data.body || asHtml(template.body) },
      example,
    )

    try {
      await sendMailNow(data.to, { ...mail, subject: `[Test] ${mail.subject}` })
    } catch (err) {
      console.error('[mail] test failed:', (err as Error).message)
      return fail(400, `The test email could not be sent: ${(err as Error).message}`)
    }

    return c.json({ ok: true })
  })

/** Public: mail programs load the pictures from here, some of them from a page of their own. */
export const emailImageApi = new Hono().get('/public/email-images/:name', async (c) => {
  const name = c.req.param('name')
  if (!/^[a-f0-9]{32}\.(?:png|jpg)$/.test(name) || !existsSync(emailImagePath(name))) return fail(404, 'Not found.')

  return c.body(await readFile(emailImagePath(name)), 200, {
    'Content-Type': name.endsWith('png') ? 'image/png' : 'image/jpeg',
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
  })
})
