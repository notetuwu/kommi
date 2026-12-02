import type { Context } from 'hono'
import type { Connections, EmailProvider } from '../../shared/admin'
import { captchaSecretWorks } from '../captcha'
import { MIN } from '../config'
import { fail } from '../errors'
import { body, text, type Api } from '../http'
import { looksLikeEmail, parseSender, sendWith } from '../mail'
import { DISCORD_WEBHOOK, postToDiscord } from '../notify'
import { paypalKeysWork } from '../paypal'
import { captchaConfig, discordConfig, emailConfig, paypalConfig, saveConnection, type EmailConfig } from '../secrets'
import { overLimit } from '../security'
import { getSettings } from '../settings'
import type { UserRow } from '../users'

const PROVIDERS: EmailProvider[] = ['smtp', 'resend', 'brevo']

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
    paypal: { on: !!paypal, locked: !!paypal?.locked, clientId: paypal?.clientId ?? '', sandbox: !!paypal?.sandbox, hasSecret: !!paypal?.secret },
    captcha: { on: !!captcha, locked: !!captcha?.locked, siteKey: captcha?.siteKey ?? '', hasSecret: !!captcha?.secret },
    discord: { on: !!discordConfig(), locked: !!discordConfig()?.locked, hasSecret: !!discordConfig() },
  }
}

/** Keys can take payments and send email in the artist's name, so only the owner may touch them. */
function owner(c: Context<{ Variables: { user: UserRow } }>, locked: boolean | undefined) {
  if (!c.get('user').is_owner) fail(403, 'Only the owner account can change connections.')
  if (locked) fail(400, "This connection is set in the server's .env file. Remove it there to manage it here.")
  if (overLimit(`connections:${c.get('user').id}`, 30, 10 * MIN)) fail(429, 'Too many attempts. Please wait a few minutes.')
}

/** Email, PayPal and the spam check: the keys that used to need editing a file on the server. */
export function connectionRoutes(api: Api) {
  api.get('/admin/connections', (c) => c.json(connections()))

  /** Saves the email settings, but only after a test email has really gone out with them. */
  api.put('/admin/connections/email', async (c) => {
    const current = emailConfig()
    owner(c, current?.locked)
    const data = await body(c)
    const provider = PROVIDERS.includes(data.provider as EmailProvider) ? (data.provider as EmailProvider) : 'smtp'
    const next: EmailConfig = {
      provider,
      host: provider === 'smtp' ? text(data.host, 200) : '',
      port: provider === 'smtp' ? Number(data.port) : 0,
      user: provider === 'smtp' ? text(data.user, 200) : '',
      // An empty box means "keep the one that is saved".
      secret: text(data.secret, 400) || (current?.provider === provider ? current.secret : ''),
      from: text(data.from, 200),
      notify: text(data.notify, 160),
    }
    if (provider === 'smtp' && !next.host) fail(400, 'Enter the mail server (host).')
    if (provider === 'smtp' && !(Number.isInteger(next.port) && next.port > 0 && next.port < 65536)) fail(400, 'Enter the port as a number, usually 587.')
    if (provider !== 'smtp' && !next.secret) fail(400, 'Paste the API key.')
    if (!looksLikeEmail(parseSender(next.from).email)) fail(400, 'Enter the address emails should come from.')
    if (!looksLikeEmail(next.notify)) fail(400, 'Enter the address where you want to get your notifications.')

    try {
      await sendWith(next, next.notify, 'Email is connected', `This is a test from your commissions site (${getSettings().artistName}).\n\nIt arrived, so email is set up. You will now get a message here for every new request and review.`)
    } catch (err) {
      console.error('[mail] connection test failed:', (err as Error).message)
      return fail(400, `The test email could not be sent, so nothing was saved. The mail service said: ${(err as Error).message}`)
    }
    saveConnection('email', next)
    return c.json(connections())
  })

  api.put('/admin/connections/paypal', async (c) => {
    const current = paypalConfig()
    owner(c, current?.locked)
    const data = await body(c)
    const clientId = text(data.clientId, 200)
    const secret = text(data.secret, 200) || (current?.clientId === clientId ? current.secret : '')
    const sandbox = data.sandbox === true
    if (!clientId || !secret) fail(400, 'Paste both the Client ID and the Secret.')
    if (!(await paypalKeysWork(clientId, secret, sandbox))) {
      fail(400, `PayPal did not accept these keys. Check that both are from the same app, and that the app is a ${sandbox ? 'Sandbox' : 'Live'} one.`)
    }
    saveConnection('paypal', { clientId, secret, sandbox })
    return c.json(connections())
  })

  api.put('/admin/connections/captcha', async (c) => {
    const current = captchaConfig()
    owner(c, current?.locked)
    const data = await body(c)
    const siteKey = text(data.siteKey, 200)
    const secret = text(data.secret, 200) || (current?.siteKey === siteKey ? current.secret : '')
    if (!siteKey || !secret) fail(400, 'Paste both the Site Key and the Secret Key.')
    if (!(await captchaSecretWorks(secret))) fail(400, 'Cloudflare does not know this Secret Key. Copy it again from the Turnstile page.')
    saveConnection('captcha', { siteKey, secret })
    return c.json(connections())
  })

  /** Saves the Discord webhook, but only after a first message has really arrived in the channel. */
  api.put('/admin/connections/discord', async (c) => {
    owner(c, discordConfig()?.locked)
    const url = text((await body(c)).url, 300)
    if (!DISCORD_WEBHOOK.test(url)) fail(400, 'That does not look like a Discord webhook address. It starts with https://discord.com/api/webhooks/')
    try {
      await postToDiscord(url, 'Discord is connected', 'New requests, messages from clients, payments and reviews will show up in this channel.')
    } catch (err) {
      console.error('[discord] connection test failed:', (err as Error).message)
      return fail(400, `The test message could not be posted, so nothing was saved. ${(err as Error).message}`)
    }
    saveConnection('discord', { url })
    return c.json(connections())
  })

  api.delete('/admin/connections/:name', (c) => {
    const name = c.req.param('name')
    if (name !== 'email' && name !== 'paypal' && name !== 'captcha' && name !== 'discord') return fail(404, 'Not found.')
    owner(c, { email: emailConfig, paypal: paypalConfig, captcha: captchaConfig, discord: discordConfig }[name]()?.locked)
    saveConnection(name, null)
    return c.json(connections())
  })
}
