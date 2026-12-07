import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Crown, KeyRound, Link2, Plus, ShieldOff, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import type { Account } from '../../../shared/types'
import { api } from '../../api'
import { queries } from '../../api/queries'
import { useSave } from '../../api/save'
import { timeAgo } from '../../lib'
import { ask, Button, CopyButton, Loader, Modal, useToast } from '../../ui'
import { AddAccount, ChangePassword } from './accounts/Dialogs'

const inviteUrl = (token: string) => `${window.location.origin}/admin/invite/${token}`

/** Settings card: who can log in, inviting someone new, and changing your own password. */
function lastSeen(account: Account): string {
  if (account.pending) return 'Has not used the invite link yet'

  return account.lastLoginAt ? `Last login ${timeAgo(account.lastLoginAt)}` : 'Never logged in'
}

export default function AccountsCard() {
  const toast = useToast()
  const cache = useQueryClient()
  const { data: me } = useQuery(queries.me())
  const { data: list } = useQuery(queries.accounts())
  const setList = (accounts: Account[]) => cache.setQueryData(queries.accounts().queryKey, accounts)
  const [adding, setAdding] = useState(false)
  const [changing, setChanging] = useState(false)
  /** A freshly made one-time link, shown once so it can be passed on. */
  const [link, setLink] = useState<{ username: string; url: string; isNew: boolean } | null>(null)

  const resetTwoFactor = useSave({ save: api.resetTwoFactor, stores: queries.accounts(), done: 'Two-step login reset' })
  const remove = useSave({ save: api.removeAccount, stores: queries.accounts(), done: 'Account removed' })
  const setOwner = useSave({ save: api.setOwner, stores: queries.accounts(), done: 'Owners updated' })
  const newLink = useSave({
    save: (account: Account) => api.newPasswordLink(account.id),
    onSaved: (result, account) => {
      setList(result.accounts)
      setLink({ username: account.username, url: inviteUrl(result.inviteToken), isNew: false })
    },
  })

  if (!me || !list) {
    return (
      <div className="card pad">
        <Loader />
      </div>
    )
  }

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Users /> Accounts
        </h3>
        <Button variant="secondary" size="sm" onClick={() => setAdding(true)}>
          <Plus />
          Add account
        </Button>
      </div>
      <p className="muted small" style={{ marginBottom: 6 }}>
        Everyone here can manage commissions. Each person has their own password, which nobody else can see.
      </p>

      {list.map((account) => (
        <div key={account.id} className="line-item">
          <div className="grow">
            <div className="row wrap" style={{ gap: 8 }}>
              <strong>{account.username}</strong>
              {account.you && <span className="chip">You</span>}
              {account.isOwner && <span className="chip">Owner</span>}
              {account.pending && <span className="badge p-partial">Waiting for password</span>}
              {account.twoFactor && <span className="badge p-paid">Two-step on</span>}
            </div>
            <div className="muted small">{lastSeen(account)}</div>
          </div>
          {account.you && (
            <Button variant="secondary" size="sm" onClick={() => setChanging(true)}>
              <KeyRound />
              Change password
            </Button>
          )}
          {me.isOwner && !account.you && !account.pending && (
            <Button
              variant="ghost"
              size="sm"
              title={
                account.isOwner
                  ? 'They keep their account, but can no longer change the connections or download the data'
                  : 'Owners can change the connections, download the data and choose other owners'
              }
              onClick={async () => {
                const question = account.isOwner
                  ? `Take the owner role away from ${account.username}?`
                  : `Make ${account.username} an owner? They can then change the connections, download all data and remove your owner role.`
                if (await ask(question, account.isOwner ? 'Take away' : 'Make owner'))
                  setOwner.mutate({ userId: account.id, owner: !account.isOwner })
              }}
            >
              <Crown />
              <span className="hide-sm">{account.isOwner ? 'Remove owner' : 'Make owner'}</span>
            </Button>
          )}
          {!account.you && !account.isOwner && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => newLink.mutate(account)}
                title="Make a one-time link so they can choose a new password"
              >
                <Link2 />
                <span className="hide-sm">{account.pending ? 'New invite link' : 'Password link'}</span>
              </Button>
              {account.twoFactor && (
                <Button
                  variant="ghost"
                  size="sm"
                  title="For a lost phone: switches their two-step login off"
                  onClick={async () => {
                    if (
                      await ask(
                        `Switch off two-step login for ${account.username}? Only do this if they asked you to.`,
                        'Switch off',
                      )
                    ) {
                      resetTwoFactor.mutate(account.id)
                    }
                  }}
                >
                  <ShieldOff />
                  <span className="hide-sm">Reset two-step</span>
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                style={{ opacity: 1 }}
                aria-label={`Remove ${account.username}`}
                onClick={async () => {
                  if (await ask(`Remove the account "${account.username}"? They will be logged out straight away.`)) {
                    remove.mutate(account.id)
                  }
                }}
              >
                <Trash2 />
              </Button>
            </>
          )}
        </div>
      ))}
      {me.isOwner && (
        <p className="muted small" style={{ marginTop: 10 }}>
          Only owners can change the connections (email, PayPal, spam check) and download the data. You can make someone
          else an owner too. If you ever lose your password, the setup guide explains how to get back in from the
          server.
        </p>
      )}

      {adding && (
        <AddAccount
          onClose={() => setAdding(false)}
          onAdded={(accounts, username, token) => {
            setList(accounts)
            setAdding(false)
            setLink({ username, url: inviteUrl(token), isNew: true })
          }}
        />
      )}
      {link && (
        <Modal title={link.isNew ? 'Account created' : 'Password link ready'} onClose={() => setLink(null)}>
          <div className="stack">
            <p className="muted small">
              Send this link to <strong>{link.username}</strong>. They open it and choose their own password - you never
              see it. The link works once and expires in 7 days. It is only shown now.
            </p>
            <div className="linkbox">
              <code>{link.url}</code>
              <CopyButton text={link.url} label="Copy" />
            </div>
            <p className="muted small">Anyone with this link can set that account's password, so send it privately.</p>
            <div className="modal-actions" style={{ marginTop: 4 }}>
              <Button onClick={() => setLink(null)}>Done</Button>
            </div>
          </div>
        </Modal>
      )}
      {changing && <ChangePassword onClose={() => setChanging(false)} onChanged={() => toast('Password changed')} />}
    </div>
  )
}
