// Getting the owner back in after a forgotten password or a lost phone. Only someone with access to the
// server can do this: by running `reset-owner` there, or by starting the app once with RESET_OWNER=1.
import { BASE_URL } from '../core/config'
import { db } from '../core/db'
import { issueInvite, ownerRow, saveTwoFactor } from './users'

/** Switches off the owner's two-step login and returns a one-time link for choosing a new password. */
export function ownerRecoveryLink(): string | null {
  const owner = ownerRow()
  if (!owner) return null
  saveTwoFactor(owner.id, null)
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(owner.id)

  return `${BASE_URL || 'https://your-site'}/admin/invite/${issueInvite(owner.id)}`
}

export function printOwnerRecoveryLink() {
  const link = ownerRecoveryLink()
  if (!link) return console.log('[recovery] There is no owner account yet. Open the site and finish the setup first.')
  console.log(`\n[recovery] Two-step login is off for the owner account "${ownerRow()?.username ?? ''}".`)
  console.log(`[recovery] Open this link to choose a new password (works once, for 7 days):\n\n  ${link}\n`)
}
