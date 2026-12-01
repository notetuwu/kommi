import type { Context } from 'hono'
import { db } from '../db'
import { fail } from '../errors'
import { body, idParam, now, type Api } from '../http'
import { accounts, findUser, issueInvite, saveTwoFactor, userById, USERNAME_RULE, type UserRow } from '../users'

/** Managing the other accounts. */
export function accountRoutes(api: Api) {
  api.get('/admin/users', (c) => c.json(accounts(c.get('user').id)))

  /** Creates an account without a password and returns the one-time link for choosing one. */
  api.post('/admin/users', async (c) => {
    const username = String((await body(c)).username ?? '').trim()
    if (!USERNAME_RULE.test(username)) fail(400, 'Usernames are 2-30 letters, numbers, dots, dashes or underscores.')
    if (findUser(username)) fail(400, 'That username is taken.')
    const result = db.prepare("INSERT INTO users (username, password_hash, is_owner, created_at) VALUES (?, '', 0, ?)").run(username, now())
    const inviteToken = issueInvite(Number(result.lastInsertRowid))
    return c.json({ accounts: accounts(c.get('user').id), inviteToken }, 201)
  })

  function otherAccount(c: Context, me: UserRow): UserRow {
    const target = userById(idParam(c))
    if (!target) fail(404, 'Account not found.')
    if (target!.id === me.id) fail(400, 'Use your own settings for your own account.')
    if (target!.is_owner) fail(400, 'Only the owner can change the owner account.')
    return target!
  }

  /** A new password link for someone who forgot theirs. Their old password keeps working until they use it. */
  api.post('/admin/users/:id/invite', (c) => {
    const me = c.get('user')
    return c.json({ accounts: accounts(me.id), inviteToken: issueInvite(otherAccount(c, me).id) })
  })

  /** For someone who lost their phone and their recovery codes. */
  api.post('/admin/users/:id/reset-2fa', (c) => {
    const me = c.get('user')
    saveTwoFactor(otherAccount(c, me).id, null)
    return c.json(accounts(me.id))
  })

  api.delete('/admin/users/:id', (c) => {
    const me = c.get('user')
    db.prepare('DELETE FROM users WHERE id = ?').run(otherAccount(c, me).id)
    return c.json(accounts(me.id))
  })
}
