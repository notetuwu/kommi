import { timingSafeEqual } from 'node:crypto'
import type { Context } from 'hono'
import { DEFAULT_SETTINGS, type SiteSettings } from '../../shared/types'
import { MIN } from '../config'
import { db } from '../db'
import { fail } from '../errors'
import { body, clientIp, text, type Api } from '../http'
import { clearSetupCode, setupCode } from '../secrets'
import { overLimit, sha256 } from '../security'
import { startSession } from '../sessions'
import { getSettings } from '../settings'
import { createOwner, MIN_PASSWORD, needsSetup, USERNAME_RULE } from '../users'

/** Only whoever holds the setup code (shown by the installer, or in the server's log) may set the site up. */
function checkCode(c: Context, code: unknown) {
  if (!needsSetup()) fail(404, 'This site is already set up. Log in instead.')
  if (overLimit(`setup:${clientIp(c)}`, 20, 15 * MIN)) fail(429, 'Too many attempts. Try again in 15 minutes.')
  const given = Buffer.from(sha256(typeof code === 'string' ? code.trim() : ''))
  if (!timingSafeEqual(given, Buffer.from(sha256(setupCode())))) fail(403, 'That setup code is not right. Copy it again from where you installed the site.')
}

/** The first-run setup page: creates the owner account and fills in the basics. */
export function setupRoutes(api: Api) {
  api.post('/public/setup/check', async (c) => {
    checkCode(c, (await body(c)).code)
    return c.json({ ok: true })
  })

  api.post('/public/setup', async (c) => {
    const data = await body(c)
    checkCode(c, data.code)

    const username = String(data.username ?? '').trim()
    const password = String(data.password ?? '')
    if (!USERNAME_RULE.test(username)) fail(400, 'Usernames are 2-30 letters, numbers, dots, dashes or underscores.')
    if (password.length < MIN_PASSWORD) fail(400, `Use at least ${MIN_PASSWORD} characters for the password.`)
    if (password.length > 256) fail(400, 'That password is too long.')
    const artistName = text(data.artistName, 60)
    if (!artistName) fail(400, 'Please enter the name your page should show.')

    const currency = text(data.currency, 3).toUpperCase()
    const accent = text(data.accent, 7)
    const settings: SiteSettings = {
      ...getSettings(),
      artistName,
      tagline: text(data.tagline, 160) || DEFAULT_SETTINGS.tagline,
      ...(/^[A-Z]{3}$/.test(currency) ? { currency } : {}),
      ...(/^#[0-9a-fA-F]{6}$/.test(accent) ? { accent } : {}),
    }

    const userId = await createOwner(username, password)
    db.prepare("INSERT INTO settings (key, value) VALUES ('site', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(JSON.stringify(settings))
    clearSetupCode()
    startSession(c, userId)
    return c.json({ ok: true }, 201)
  })
}
