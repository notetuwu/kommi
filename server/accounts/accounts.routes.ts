import { type Context, Hono } from 'hono'
import { newAccountSchema } from '../../shared/schemas/account'
import { db } from '../core/db'
import { fail } from '../core/errors'
import { type AdminEnv, idParam, now } from '../core/http'
import { validate } from '../core/validate'
import { accounts, findUser, issueInvite, saveTwoFactor, type UserRow, userById } from './users'

function otherAccount(c: Context, me: UserRow): UserRow {
  const target = userById(idParam(c))
  if (!target) return fail(404, 'Account not found.')
  if (target.id === me.id) return fail(400, 'Use your own settings for your own account.')
  if (target.is_owner) return fail(400, 'This is an owner account. Take the owner role away first.')

  return target
}

/** Gives or takes the owner role. Only an owner may, and never for themselves, so one owner always remains. */
function setOwner(c: Context<AdminEnv>, isOwner: boolean) {
  const me = c.get('user')
  if (!me.is_owner) return fail(403, 'Only an owner can choose who else is an owner.')
  const target = userById(idParam(c))
  if (!target) return fail(404, 'Account not found.')
  if (target.id === me.id) return fail(400, 'Another owner has to change this for you.')
  if (isOwner && !target.password_hash) return fail(400, 'They need to choose their password first.')
  // Any password link still out there was made while the account had other rights, so it stops working.
  db.prepare('UPDATE users SET is_owner = ?, invite_hash = NULL, invite_expires = NULL WHERE id = ?').run(
    isOwner ? 1 : 0,
    target.id,
  )

  return c.json(accounts(me.id))
}

/** Managing the other accounts. */
export const accountApi = new Hono<AdminEnv>()
  .get('/admin/users', (c) => c.json(accounts(c.get('user').id)))

  /** Creates an account without a password and returns the one-time link for choosing one. */
  .post('/admin/users', validate('json', newAccountSchema), (c) => {
    const { username } = c.req.valid('json')
    if (findUser(username)) return fail(400, 'That username is taken.')
    const result = db
      .prepare("INSERT INTO users (username, password_hash, is_owner, created_at) VALUES (?, '', 0, ?)")
      .run(username, now())
    const inviteToken = issueInvite(Number(result.lastInsertRowid))

    return c.json({ accounts: accounts(c.get('user').id), inviteToken }, 201)
  })

  /** A new password link for someone who forgot theirs. Their old password keeps working until they use it. */
  .post('/admin/users/:id/invite', (c) => {
    const me = c.get('user')
    return c.json({ accounts: accounts(me.id), inviteToken: issueInvite(otherAccount(c, me).id) })
  })

  /** For someone who lost their phone and their recovery codes. */
  .post('/admin/users/:id/reset-2fa', (c) => {
    const me = c.get('user')
    saveTwoFactor(otherAccount(c, me).id, null)

    return c.json(accounts(me.id))
  })

  .put('/admin/users/:id/owner', (c) => setOwner(c, true))
  .delete('/admin/users/:id/owner', (c) => setOwner(c, false))

  .delete('/admin/users/:id', (c) => {
    const me = c.get('user')
    db.prepare('DELETE FROM users WHERE id = ?').run(otherAccount(c, me).id)

    return c.json(accounts(me.id))
  })
