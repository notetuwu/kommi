import { randomBytes } from 'node:crypto'
import { Hono } from 'hono'
import { deleteCookie, getCookie } from 'hono/cookie'
import { createMiddleware } from 'hono/factory'
import { changePasswordSchema, choosePasswordSchema, codeSchema, loginSchema } from '../../shared/schemas/account'
import type { AdminSession } from '../../shared/types'
import { MIN, PROD, SESSION_COOKIE } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { type AdminEnv, clientIp } from '../core/http'
import { hashPassword, hit, isLimited, overLimit, sha256, verifyPassword } from '../core/security'
import { validate } from '../core/validate'
import { artistEmail, mailEnabled } from '../mail/mail'
import { captchaSiteKey } from '../requests/captcha'
import { guardUntil } from '../requests/guard'
import { getSettings } from '../site/settings'
import { startSession } from './sessions'
import { newSecret, otpauthUri, verifyCode } from './totp'
import {
  cleanRecoveryCode,
  dummyHash,
  findUser,
  passSecondStep,
  saveTwoFactor,
  twoFactorOf,
  type UserRow,
  userForInvite,
} from './users'

/** Invite links, logging in and logging out. No login needed. */
export const authPublicApi = new Hono()
  /** Lets the invited person see whose account the link is for. */
  .get('/public/invite/:token', (c) => c.json({ username: userForInvite(c).username }))

  /** The invited person chooses their own password. Nobody else ever sees it. */
  .post('/public/invite/:token', validate('json', choosePasswordSchema), async (c) => {
    const user = userForInvite(c)
    const hash = await hashPassword(c.req.valid('json').password)

    db.prepare('UPDATE users SET password_hash = ?, invite_hash = NULL, invite_expires = NULL WHERE id = ?').run(
      hash,
      user.id,
    )

    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id)

    return c.json({ ok: true, username: user.username })
  })

  .post('/admin/login', validate('json', loginSchema), async (c) => {
    const ipKey = `login:${clientIp(c)}`
    // Per-address limit stops guessing; the global one blunts guessing spread over many addresses.
    if (isLimited(ipKey, 5) || isLimited('login:all', 40))
      return fail(429, 'Too many attempts. Try again in 15 minutes.')

    const wrong = () => {
      hit(ipKey, 15 * MIN)
      hit('login:all', 15 * MIN)
    }

    const { username, password, code } = c.req.valid('json')
    const user = findUser(username)
    const passwordOk = await verifyPassword(password, user?.password_hash || dummyHash)
    if (!user || !passwordOk || !user.password_hash) {
      wrong()
      return fail(401, 'Wrong username or password.')
    }

    const twoFactor = twoFactorOf(user)
    if (twoFactor?.enabled) {
      if (!code) return fail(401, 'Enter the code from your authenticator app.', { needCode: true })

      if (!passSecondStep(user.id, twoFactor, code)) {
        wrong()
        fail(401, 'That code is not right. Use the newest one from your app.', { needCode: true })
      }
    }

    startSession(c, user.id)

    return c.json({ ok: true })
  })

  .post('/admin/logout', (c) => {
    const token = getCookie(c, SESSION_COOKIE)
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token))
    deleteCookie(c, SESSION_COOKIE, { path: '/', secure: PROD })

    return c.json({ ok: true })
  })

/** Lets a request through only with a valid login cookie. Every route mounted after it is private. */
export const requireLogin = createMiddleware<AdminEnv>(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE)
  const user = token
    ? (db
        .prepare(
          'SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?',
        )
        .get(sha256(token), Date.now()) as UserRow | undefined)
    : undefined

  if (!user) return fail(401, 'Please log in.')
  c.set('user', user)
  await next()
})

const TOO_MANY = 'Too many attempts. Try again in 15 minutes.'

/** What a logged-in account does to itself: two-step login, password, signing out everywhere. */
export const authApi = new Hono<AdminEnv>()
  .get('/admin/me', (c) => {
    const user = c.get('user')
    return c.json({
      ok: true,
      emailEnabled: mailEnabled(),
      captchaEnabled: !!captchaSiteKey(),
      guardUntil: guardUntil(getSettings()),
      notifyEmail: artistEmail(),
      twoFactor: !!twoFactorOf(user)?.enabled,
      username: user.username,
      isOwner: !!user.is_owner,
    } satisfies AdminSession)
  })

  /** Step 1 of switching on two-step login: a fresh secret to add to the authenticator app. */
  .post('/admin/2fa/setup', (c) => {
    const user = c.get('user')
    if (twoFactorOf(user)?.enabled) return fail(400, 'Two-step login is already on.')
    const secret = newSecret()

    saveTwoFactor(user.id, { secret, enabled: false, lastStep: 0, recovery: [] })

    return c.json({ secret, uri: otpauthUri(secret, `${getSettings().artistName} commissions`, user.username) })
  })

  /** Step 2: prove the app is set up by entering a code. Returns the recovery codes, shown once. */
  .post('/admin/2fa/enable', validate('json', codeSchema), (c) => {
    const user = c.get('user')
    if (overLimit(`2fa:${user.id}`, 10, 15 * MIN)) return fail(429, TOO_MANY)
    const pending = twoFactorOf(user)
    if (!pending || pending.enabled) return fail(400, 'Start the setup again.')
    const code = c.req.valid('json').code.replace(/\s+/g, '')
    const step = /^\d{6}$/.test(code) ? verifyCode(pending.secret, code, 0) : null
    if (step === null) return fail(400, 'That code is not right. Use the newest one from your app.')
    const recoveryCodes = Array.from({ length: 8 }, () => {
      const raw = randomBytes(5).toString('hex')
      return `${raw.slice(0, 5)}-${raw.slice(5)}`
    })

    const recovery = recoveryCodes.map((item) => sha256(cleanRecoveryCode(item)))

    saveTwoFactor(user.id, { ...pending, enabled: true, lastStep: step, recovery })

    return c.json({ recoveryCodes })
  })

  .post('/admin/2fa/disable', validate('json', codeSchema), (c) => {
    const user = c.get('user')
    if (overLimit(`2fa:${user.id}`, 10, 15 * MIN)) return fail(429, TOO_MANY)
    const twoFactor = twoFactorOf(user)
    if (twoFactor?.enabled && !passSecondStep(user.id, twoFactor, c.req.valid('json').code))
      return fail(400, 'That code is not right.')

    saveTwoFactor(user.id, null)

    return c.json({ ok: true })
  })

  /** Signs this account out on every device, e.g. after a laptop is lost. */
  .post('/admin/logout-all', (c) => {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(c.get('user').id)
    deleteCookie(c, SESSION_COOKIE, { path: '/', secure: PROD })

    return c.json({ ok: true })
  })

  .post('/admin/password', validate('json', changePasswordSchema), async (c) => {
    const user = c.get('user')
    if (overLimit(`password:${user.id}`, 10, 15 * MIN)) return fail(429, TOO_MANY)
    const { current, next } = c.req.valid('json')
    if (!(await verifyPassword(current, user.password_hash))) return fail(400, 'Your current password is not right.')
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await hashPassword(next), user.id)
    // Every other device is signed out; this one stays in.
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(
      user.id,
      sha256(getCookie(c, SESSION_COOKIE) ?? ''),
    )

    return c.json({ ok: true })
  })
