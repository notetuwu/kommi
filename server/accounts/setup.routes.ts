import { timingSafeEqual } from 'node:crypto'
import { type Context, Hono } from 'hono'
import { setupCodeSchema, setupSchema } from '../../shared/schemas/account'
import { DEFAULT_SETTINGS, type SiteSettings, workKind } from '../../shared/types'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { clientIp } from '../core/http'
import { clearSetupCode, setupCode } from '../core/secrets'
import { overLimit, sha256 } from '../core/security'
import { validate } from '../core/validate'
import { getSettings } from '../site/settings'
import { applyWorkKind } from '../site/work-kinds'
import { startSession } from './sessions'
import { createOwner, needsSetup } from './users'

/** Only whoever holds the setup code (shown by the installer, or in the server's log) may set the site up. */
function checkCode(c: Context, code: string) {
  if (!needsSetup()) return fail(404, 'This site is already set up. Log in instead.')
  if (overLimit(`setup:${clientIp(c)}`, 20, 15 * MIN)) return fail(429, 'Too many attempts. Try again in 15 minutes.')
  const given = Buffer.from(sha256(code))
  if (!timingSafeEqual(given, Buffer.from(sha256(setupCode()))))
    return fail(403, 'That setup code is not right. Copy it again from where you installed the site.')
}

/** The first-run setup page: creates the owner account and fills in the basics. */
export const setupApi = new Hono()
  .post('/public/setup/check', validate('json', setupCodeSchema), (c) => {
    checkCode(c, c.req.valid('json').code)
    return c.json({ ok: true })
  })

  .post('/public/setup', validate('json', setupSchema), async (c) => {
    const data = c.req.valid('json')

    checkCode(c, data.code)

    const currency = data.currency.toUpperCase()
    const kind = workKind(data.kind)
    let settings: SiteSettings = {
      ...getSettings(),
      artistName: data.artistName,
      tagline: data.tagline || kind?.tagline || DEFAULT_SETTINGS.tagline,
      ...(/^[A-Z]{3}$/.test(currency) ? { currency } : {}),
      ...(/^#[0-9a-fA-F]{6}$/.test(data.accent) ? { accent: data.accent } : {}),
    }

    if (kind) settings = applyWorkKind(settings, kind, 'fresh')

    const userId = await createOwner(data.username, data.password)

    db.prepare(
      "INSERT INTO settings (key, value) VALUES ('site', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    ).run(JSON.stringify(settings))
    clearSetupCode()
    startSession(c, userId)

    return c.json({ ok: true }, 201)
  })
