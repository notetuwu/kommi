import { useState, type FormEvent } from 'react'
import type { Account } from '../../../../shared/types'
import { api } from '../../../api'
import { Button, Field, FormError, Modal } from '../../../ui'

export function AddAccount({ onClose, onAdded }: { onClose: () => void; onAdded: (accounts: Account[], username: string, token: string) => void }) {
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const result = await api.addAccount(username.trim())
      onAdded(result.accounts, username.trim(), result.inviteToken)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal title="Add an account" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <p className="muted small">Pick a username for them. You then get a one-time link they use to choose their own password.</p>
        <Field label="Username">
          <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={30} autoCapitalize="none" spellCheck={false} autoFocus required placeholder="e.g. alex" />
        </Field>
        <FormError message={error} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Create and get link
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function ChangePassword({ onClose, onChanged }: { onClose: () => void; onChanged: () => void }) {
  const [form, setForm] = useState({ current: '', next: '', repeat: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (form.next !== form.repeat) return setError('The two new passwords do not match.')
    setBusy(true)
    setError(null)
    try {
      await api.changePassword(form.current, form.next)
      onChanged()
      onClose()
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal title="Change your password" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <Field label="Current password">
          <input className="input" type="password" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} autoComplete="current-password" autoFocus required />
        </Field>
        <Field label="New password" hint="At least 12 characters. Other devices will be logged out.">
          <input className="input" type="password" value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} autoComplete="new-password" minLength={12} required />
        </Field>
        <Field label="Type the new one again">
          <input className="input" type="password" value={form.repeat} onChange={(e) => setForm({ ...form, repeat: e.target.value })} autoComplete="new-password" required />
        </Field>
        <FormError message={error} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Change password
          </Button>
        </div>
      </form>
    </Modal>
  )
}
