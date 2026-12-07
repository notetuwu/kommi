import type { Context } from 'hono'
import { setCookie } from 'hono/cookie'
import { MIN, PROD, SESSION_COOKIE, SESSION_DAYS } from '../core/config'
import { db } from '../core/db'
import { now } from '../core/http'
import { newToken, sha256 } from '../core/security'

/** Logs an account in on this browser. Only the hash of the session token is stored. */
export function startSession(c: Context, userId: number) {
  const token = newToken()
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * MIN

  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now())

  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    sha256(token),
    userId,
    expires,
    Date.now(),
  )

  db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(now(), userId)

  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: PROD,
    sameSite: 'Strict',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  })
}
