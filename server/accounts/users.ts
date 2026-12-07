import { randomBytes } from 'node:crypto'
import type { Context } from 'hono'
import type { Account } from '../../shared/types'
import { MIN } from '../core/config'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { clientIp, now } from '../core/http'
import { hashPassword, newToken, overLimit, sha256 } from '../core/security'
import { verifyCode } from './totp'

export interface TwoFactor {
  secret: string
  enabled: boolean
  /** Time step of the last accepted code, so each code works once. */
  lastStep: number
  /** Hashes of the unused one-time recovery codes. */
  recovery: string[]
}

export interface UserRow {
  id: number
  username: string
  password_hash: string
  is_owner: number
  twofa: string | null
  invite_hash: string | null
  invite_expires: number | null
  created_at: string
  last_login_at: string | null
}

export const INVITE_DAYS = 7

/** The first owner. There can be more, but setup and recovery from the server go to this one. */
export const ownerRow = () =>
  db.prepare('SELECT * FROM users WHERE is_owner = 1 ORDER BY id LIMIT 1').get() as UserRow | undefined

// Installs from before the setup page kept the owner's password in .env. Move it into the database once.
{
  const owner = ownerRow()
  const legacy = process.env.ADMIN_PASSWORD_HASH
  if (owner && !owner.password_hash && legacy)
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(legacy, owner.id)
}

/** True until someone has created the owner account on the setup page. */
export const needsSetup = () => !ownerRow()?.password_hash

/** Creates the owner account (or completes a half-made one) with the name and password chosen during setup. */
export async function createOwner(username: string, password: string): Promise<number> {
  const hash = await hashPassword(password)
  const owner = ownerRow()
  if (owner) {
    db.prepare('UPDATE users SET username = ?, password_hash = ? WHERE id = ?').run(username, hash, owner.id)
    return owner.id
  }

  return Number(
    db
      .prepare('INSERT INTO users (username, password_hash, is_owner, created_at) VALUES (?, ?, 1, ?)')
      .run(username, hash, now()).lastInsertRowid,
  )
}

// Checked when the username is unknown, so a wrong username takes as long as a wrong password.
export const dummyHash = await hashPassword(randomBytes(16).toString('hex'))

export const findUser = (username: string) =>
  db.prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE').get(username) as UserRow | undefined
export const userById = (id: number) => db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined

export function twoFactorOf(user: UserRow): TwoFactor | null {
  if (!user.twofa) return null

  try {
    return JSON.parse(user.twofa) as TwoFactor
  } catch {
    return null
  }
}

export const saveTwoFactor = (userId: number, value: TwoFactor | null) =>
  db.prepare('UPDATE users SET twofa = ? WHERE id = ?').run(value ? JSON.stringify(value) : null, userId)

export const cleanRecoveryCode = (raw: string) => raw.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Accepts a 6-digit app code or a recovery code, and uses it up. */
export function passSecondStep(userId: number, twoFactor: TwoFactor, raw: string): boolean {
  const code = raw.replace(/\s+/g, '').slice(0, 40)
  if (/^\d{6}$/.test(code)) {
    const step = verifyCode(twoFactor.secret, code, twoFactor.lastStep)
    if (step === null) return false
    saveTwoFactor(userId, { ...twoFactor, lastStep: step })

    return true
  }

  const hash = sha256(cleanRecoveryCode(code))
  if (!twoFactor.recovery.includes(hash)) return false
  saveTwoFactor(userId, { ...twoFactor, recovery: twoFactor.recovery.filter((h) => h !== hash) })

  return true
}

export const accounts = (currentId: number): Account[] =>
  (db.prepare('SELECT * FROM users ORDER BY is_owner DESC, id').all() as UserRow[]).map((u) => ({
    id: u.id,
    username: u.username,
    isOwner: !!u.is_owner,
    pending: !u.is_owner && !u.password_hash,
    twoFactor: !!twoFactorOf(u)?.enabled,
    lastLoginAt: u.last_login_at,
    you: u.id === currentId,
  }))

/** Makes a fresh one-time link for choosing a password. Only its hash is stored. */
export function issueInvite(userId: number): string {
  const token = newToken()
  db.prepare('UPDATE users SET invite_hash = ?, invite_expires = ? WHERE id = ?').run(
    sha256(token),
    Date.now() + INVITE_DAYS * 24 * 60 * MIN,
    userId,
  )

  return token
}

export function userForInvite(c: Context): UserRow {
  if (overLimit(`invite:${clientIp(c)}`, 30, 15 * MIN)) return fail(429, 'Too many attempts. Try again later.')
  const token = c.req.param('token') ?? ''
  const user = /^[A-Za-z0-9_-]{20,80}$/.test(token)
    ? (db.prepare('SELECT * FROM users WHERE invite_hash = ? AND invite_expires > ?').get(sha256(token), Date.now()) as
        | UserRow
        | undefined)
    : undefined

  if (!user) return fail(404, 'This link has expired or was already used. Ask for a new one.')

  return user
}
