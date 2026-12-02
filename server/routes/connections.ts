import { type Context, Hono } from 'hono'
import type { Connections } from '../../shared/admin'
import {
  captchaConnectionSchema,
  discordConnectionSchema,
  emailConnectionSchema,
  paypalConnectionSchema,
} from '../../shared/schemas/connections'
import { captchaSecretWorks } from '../captcha'
import { MIN } from '../config'
import { fail } from '../errors'
import type { AdminEnv } from '../http'
import { looksLikeEmail, parseSender, sendWith } from '../mail'
import { DISCORD_WEBHOOK, postToDiscord } from '../notify'
import { paypalKeysWork } from '../paypal'
import { captchaConfig, discordConfig, type EmailConfig, emailConfig, paypalConfig, saveConnection } from '../secrets'
import { overLimit } from '../security'
import { getSettings } from '../settings'
import type { UserRow } from '../users'
import { validate } from '../validate'

/** What Settings shows. Passwords and secret keys never leave the server: only whether one is saved. */
function connections(): Connections {
  const email = emailConfig()
  const paypal = paypalConfig()
  const captcha = captchaConfig()
  return {
    email: {
      on: !!email,
      locked: !!email?.locked,
      provider: email?.provider ?? 'smtp',
      host: email?.host ?? '',
      port: email?.port ?? 587,
      user: email?.user ?? '',
      from: email?.from ?? '',
      notify: email?.notify ?? '',
      hasSecret: !!email?.secret,
    },
    paypal: {
      on: !!paypal,
      locked: !!paypal?.locked,
      clientId: paypal?.clientId ?? '',
      sandbox: !!paypal?.sandbox,
      hasSecret: !!paypal?.secret,
    },
    captcha: {
      on: !!captcha,
      locked: !!captcha?.locked,
      siteKey: captcha?.siteKey ?? '',
      hasSecret: !!captcha?.secret,
    },
    discord: { on: !!discordConfig(), locked: !!discordConfig()?.locked, hasSecret: !!discordConfig() },
  }
}

/** Keys can take payments and send email in the artist's name, so only the owner may touch them. */
function owner(c: Context<{ Variables: { user: UserRow } }>, locked: boolean | undefined) {
  if (!c.get('user').is_owner) return fail(403, 'Only the owner account can change connections.')
  if (locked) return fail(400, "This connection is set in the server's .env file. Remove it there to manage it here.")
  if (overLimit(`connections:${c.get('user').id}`, 30, 10 * MIN))
    return fail(429, 'Too many attempts. Please wait a few minutes.')
}

/** Email, PayPal and the spam check: the keys that used to need editing a file on the server. */
export const connectionApi = new Hono<AdminEnv>()
  .get('/admin/connections', (c) => c.json(connections()))

  /** Saves the email settings, but only after a test email has really gone out with them. */
  .put('/admin/connections/email', validate('json', emailConnectionSchema), async (c) => {
    const current = emailConfig()
    owner(c, current?.locked)
    const data = c.req.valid('json')
    const smtp = data.provider === 'smtp'
    const next: EmailConfig = {
      provider: data.provider,
      host: smtp ? data.host : '',
      port: smtp ? data.port : 0,
      user: smtp ? data.user : '',
      // An empty box means "keep the one that is saved".
      secret: data.secret || (current?.provider === data.provider ? current.secret : ''),
      from: data.from,
      notify: data.notify,
    }
    if (smtp && !next.host) return fail(400, 'Enter the mail server (host).')
    if (smtp && !(Number.isInteger(next.port) && next.port > 0 && next.port < 65536))
      return fail(400, 'Enter the port as a number, usually 587.')
    if (!smtp && !next.secret) return fail(400, 'Paste the API key.')
    if (!looksLikeEmail(parseSender(next.from).email)) return fail(400, 'Enter the address emails should come from.')
    if (!looksLikeEmail(next.notify)) return fail(400, 'Enter the address where you want to get your notifications.')

    try {
      await sendWith(next, next.notify, {
        subject: 'Email is connected',
        text: `This is a test from your commissions site (${getSettings().artistName}).\n\nIt arrived, so email is set up. You will now get a message here for every new request and review.`,
      })
    } catch (err) {
      console.error('[mail] connection test failed:', (err as Error).message)
      return fail(
        400,
        `The test email could not be sent, so nothing was saved. The mail service said: ${(err as Error).message}`,
      )
    }
    saveConnection('email', next)
    return c.json(connections())
  })

  .put('/admin/connections/paypal', validate('json', paypalConnectionSchema), async (c) => {
    const current = paypalConfig()
    owner(c, current?.locked)
    const data = c.req.valid('json')
    const clientId = data.clientId
    const secret = data.secret || (current?.clientId === clientId ? current.secret : '')
    const sandbox = data.sandbox === true
    if (!clientId || !secret) return fail(400, 'Paste both the Client ID and the Secret.')
    if (!(await paypalKeysWork(clientId, secret, sandbox))) {
      fail(
        400,
        `PayPal did not accept these keys. Check that both are from the same app, and that the app is a ${sandbox ? 'Sandbox' : 'Live'} one.`,
      )
    }
    saveConnection('paypal', { clientId, secret, sandbox })
    return c.json(connections())
  })

  .put('/admin/connections/captcha', validate('json', captchaConnectionSchema), async (c) => {
    const current = captchaConfig()
    owner(c, current?.locked)
    const data = c.req.valid('json')
    const siteKey = data.siteKey
    const secret = data.secret || (current?.siteKey === siteKey ? current.secret : '')
    if (!siteKey || !secret) return fail(400, 'Paste both the Site Key and the Secret Key.')
    if (!(await captchaSecretWorks(secret)))
      return fail(400, 'Cloudflare does not know this Secret Key. Copy it again from the Turnstile page.')
    saveConnection('captcha', { siteKey, secret })
    return c.json(connections())
  })

  /** Saves the Discord webhook, but only after a first message has really arrived in the channel. */
  .put('/admin/connections/discord', validate('json', discordConnectionSchema), async (c) => {
    owner(c, discordConfig()?.locked)
    const { url } = c.req.valid('json')
    if (!DISCORD_WEBHOOK.test(url))
      return fail(
        400,
        'That does not look like a Discord webhook address. It starts with https://discord.com/api/webhooks/',
      )
    try {
      await postToDiscord(
        url,
        'Discord is connected',
        'New requests, messages from clients, payments and reviews will show up in this channel.',
      )
    } catch (err) {
      console.error('[discord] connection test failed:', (err as Error).message)
      return fail(400, `The test message could not be posted, so nothing was saved. ${(err as Error).message}`)
    }
    saveConnection('discord', { url })
    return c.json(connections())
  })

  .delete('/admin/connections/:name', (c) => {
    const name = c.req.param('name')
    if (name !== 'email' && name !== 'paypal' && name !== 'captcha' && name !== 'discord')
      return fail(404, 'Not found.')
    owner(
      c,
      { email: emailConfig, paypal: paypalConfig, captcha: captchaConfig, discord: discordConfig }[name]()?.locked,
    )
    saveConnection(name, null)
    return c.json(connections())
  })
