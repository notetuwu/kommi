import { KeyRound, Link2, Plus, ShieldOff, Trash2, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Account, AdminSession } from '../../../shared/types'
import { api } from '../../api'
import { timeAgo } from '../../lib'
import { Button, CopyButton, Loader, Modal, useToast } from '../../ui'
import { AddAccount, ChangePassword } from './accounts/Dialogs'

const inviteUrl = (token: string) => `${window.location.origin}/admin/invite/${token}`

/** Settings card: who can log in, inviting someone new, and changing your own password. */
export default function AccountsCard() {
  const toast = useToast()
  const [me, setMe] = useState<AdminSession | null>(null)
  const [list, setList] = useState<Account[] | null>(null)
  const [adding, setAdding] = useState(false)
  const [changing, setChanging] = useState(false)
  /** A freshly made one-time link, shown once so it can be passed on. */
  const [link, setLink] = useState<{ username: string; url: string; isNew: boolean } | null>(null)

  useEffect(() => {
    Promise.all([api.me(), api.accounts()])
      .then(([session, accounts]) => {
        setMe(session)
        setList(accounts)
      })
      .catch((err: Error) => toast(err.message, 'error'))
  }, [toast])

  if (!me || !list) {
    return (
      <div className="card pad">
        <Loader />
      </div>
    )
  }

  const act = async (work: () => Promise<Account[]>, done: string) => {
    try {
      setList(await work())
      toast(done)
    } catch (err) {
      toast((err as Error).message, 'error')
    }
  }

  const newLink = async (account: Account) => {
    try {
      const result = await api.newPasswordLink(account.id)
      setList(result.accounts)
      setLink({ username: account.username, url: inviteUrl(result.inviteToken), isNew: false })
    } catch (err) {
      toast((err as Error).message, 'error')
    }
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
            <div className="muted small">
              {account.pending ? 'Has not used the invite link yet' : account.lastLoginAt ? `Last login ${timeAgo(account.lastLoginAt)}` : 'Never logged in'}
            </div>
          </div>
          {account.you && (
            <Button variant="secondary" size="sm" onClick={() => setChanging(true)}>
              <KeyRound />
              Change password
            </Button>
          )}
          {!account.you && !account.isOwner && (
            <>
              <Button variant="ghost" size="sm" onClick={() => void newLink(account)} title="Make a one-time link so they can choose a new password">
                <Link2 />
                <span className="hide-sm">{account.pending ? 'New invite link' : 'Password link'}</span>
              </Button>
              {account.twoFactor && (
                <Button
                  variant="ghost"
                  size="sm"
                  title="For a lost phone: switches their two-step login off"
                  onClick={() => {
                    if (window.confirm(`Switch off two-step login for ${account.username}? Only do this if they asked you to.`)) {
                      void act(() => api.resetTwoFactor(account.id), 'Two-step login reset')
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
                onClick={() => {
                  if (window.confirm(`Remove the account "${account.username}"? They will be logged out straight away.`)) {
                    void act(() => api.removeAccount(account.id), 'Account removed')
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
          As the owner, only you can change the connections (email, PayPal, spam check). If you ever lose your password,
          the setup guide explains how to get back in from the server.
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
