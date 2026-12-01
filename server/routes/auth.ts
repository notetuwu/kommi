import { randomBytes } from 'node:crypto'
import { deleteCookie, getCookie } from 'hono/cookie'
import type { AdminSession } from '../../shared/types'
import { captchaSiteKey } from '../captcha'
import { MIN, PROD, SESSION_COOKIE } from '../config'
import { db } from '../db'
import { fail } from '../errors'
import { body, clientIp, type Api } from '../http'
import { artistEmail, mailEnabled } from '../mail'
import { hashPassword, hit, isLimited, overLimit, sha256, verifyPassword } from '../security'
import { startSession } from '../sessions'
import { getSettings } from '../settings'
import { newSecret, otpauthUri, verifyCode } from '../totp'
import { cleanRecoveryCode, dummyHash, findUser, MIN_PASSWORD, passSecondStep, saveTwoFactor, twoFactorOf, userForInvite, type UserRow } from '../users'

/** Invite links, logging in and out, and what an account does to itself. Routes registered after this need a login. */
export function authRoutes(api: Api) {
  /** Lets the invited person see whose account the link is for. */
  api.get('/public/invite/:token', (c) => c.json({ username: userForInvite(c).username }))

  /** The invited person chooses their own password. Nobody else ever sees it. */
  api.post('/public/invite/:token', async (c) => {
    const user = userForInvite(c)
    const password = String((await body(c)).password ?? '')
    if (password.length < MIN_PASSWORD) fail(400, `Use at least ${MIN_PASSWORD} characters.`)
    if (password.length > 256) fail(400, 'That password is too long.')
    db.prepare('UPDATE users SET password_hash = ?, invite_hash = NULL, invite_expires = NULL WHERE id = ?').run(await hashPassword(password), user.id)
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id)
    return c.json({ ok: true, username: user.username })
  })

  // ---- Auth --------------------------------------------------------------------------

  api.post('/admin/login', async (c) => {
    const ip = clientIp(c)
    const ipKey = `login:${ip}`
    // Per-address limit stops guessing; the global one blunts guessing spread over many addresses.
    if (isLimited(ipKey, 5) || isLimited('login:all', 40)) fail(429, 'Too many attempts. Try again in 15 minutes.')

    const data = await body(c)
    const username = typeof data.username === 'string' ? data.username.trim().slice(0, 30) : ''
    const password = typeof data.password === 'string' ? data.password.slice(0, 256) : ''
    const user = findUser(username)
    const stored = user?.password_hash || dummyHash
    const passwordOk = await verifyPassword(password, stored)
    if (!user || !passwordOk || !user.password_hash) {
      hit(ipKey, 15 * MIN)
      hit('login:all', 15 * MIN)
      fail(401, 'Wrong username or password.')
    }

    const twoFactor = twoFactorOf(user!)
    if (twoFactor?.enabled) {
      const code = typeof data.code === 'string' ? data.code : ''
      if (!code) return c.json({ error: 'Enter the code from your authenticator app.', needCode: true }, 401)
      if (!passSecondStep(user!.id, twoFactor, code)) {
        hit(ipKey, 15 * MIN)
        hit('login:all', 15 * MIN)
        return c.json({ error: 'That code is not right. Use the newest one from your app.', needCode: true }, 401)
      }
    }

    startSession(c, user!.id)
    return c.json({ ok: true })
  })

  api.post('/admin/logout', (c) => {
    const token = getCookie(c, SESSION_COOKIE)
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token))
    deleteCookie(c, SESSION_COOKIE, { path: '/', secure: PROD })
    return c.json({ ok: true })
  })

  api.use('/admin/*', async (c, next) => {
    const token = getCookie(c, SESSION_COOKIE)
    const user = token
      ? (db
          .prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?')
          .get(sha256(token), Date.now()) as UserRow | undefined)
      : undefined
    if (!user) fail(401, 'Please log in.')
    c.set('user', user!)
    await next()
  })

  api.get('/admin/me', (c) => {
    const user = c.get('user')
    return c.json({
      ok: true,
      emailEnabled: mailEnabled(),
      captchaEnabled: !!captchaSiteKey(),
      notifyEmail: artistEmail(),
      twoFactor: !!twoFactorOf(user)?.enabled,
      username: user.username,
      isOwner: !!user.is_owner,
    } satisfies AdminSession)
  })

  /** Step 1 of switching on two-step login: a fresh secret to add to the authenticator app. */
  api.post('/admin/2fa/setup', (c) => {
    const user = c.get('user')
    if (twoFactorOf(user)?.enabled) fail(400, 'Two-step login is already on.')
    const secret = newSecret()
    saveTwoFactor(user.id, { secret, enabled: false, lastStep: 0, recovery: [] })
    return c.json({ secret, uri: otpauthUri(secret, `${getSettings().artistName} commissions`, user.username) })
  })

  /** Step 2: prove the app is set up by entering a code. Returns the recovery codes, shown once. */
  api.post('/admin/2fa/enable', async (c) => {
    const user = c.get('user')
    if (overLimit(`2fa:${user.id}`, 10, 15 * MIN)) fail(429, 'Too many attempts. Try again in 15 minutes.')
    const pending = twoFactorOf(user)
    if (!pending || pending.enabled) fail(400, 'Start the setup again.')
    const code = String((await body(c)).code ?? '').replace(/\s+/g, '')
    const step = /^\d{6}$/.test(code) ? verifyCode(pending!.secret, code, 0) : null
    if (step === null) fail(400, 'That code is not right. Use the newest one from your app.')
    const recoveryCodes = Array.from({ length: 8 }, () => {
      const raw = randomBytes(5).toString('hex')
      return `${raw.slice(0, 5)}-${raw.slice(5)}`
    })
    saveTwoFactor(user.id, { ...pending!, enabled: true, lastStep: step!, recovery: recoveryCodes.map((item) => sha256(cleanRecoveryCode(item))) })
    return c.json({ recoveryCodes })
  })

  api.post('/admin/2fa/disable', async (c) => {
    const user = c.get('user')
    if (overLimit(`2fa:${user.id}`, 10, 15 * MIN)) fail(429, 'Too many attempts. Try again in 15 minutes.')
    const twoFactor = twoFactorOf(user)
    if (twoFactor?.enabled && !passSecondStep(user.id, twoFactor, String((await body(c)).code ?? ''))) {
      fail(400, 'That code is not right.')
    }
    saveTwoFactor(user.id, null)
    return c.json({ ok: true })
  })

  /** Signs this account out on every device, e.g. after a laptop is lost. */
  api.post('/admin/logout-all', (c) => {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(c.get('user').id)
    deleteCookie(c, SESSION_COOKIE, { path: '/', secure: PROD })
    return c.json({ ok: true })
  })

  api.post('/admin/password', async (c) => {
    const user = c.get('user')
    if (overLimit(`password:${user.id}`, 10, 15 * MIN)) fail(429, 'Too many attempts. Try again in 15 minutes.')
    const data = await body(c)
    const next = String(data.next ?? '')
    if (!(await verifyPassword(String(data.current ?? '').slice(0, 256), user.password_hash))) fail(400, 'Your current password is not right.')
    if (next.length < MIN_PASSWORD) fail(400, `Use at least ${MIN_PASSWORD} characters.`)
    if (next.length > 256) fail(400, 'That password is too long.')
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await hashPassword(next), user.id)
    // Every other device is signed out; this one stays in.
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(user.id, sha256(getCookie(c, SESSION_COOKIE) ?? ''))
    return c.json({ ok: true })
  })
}
