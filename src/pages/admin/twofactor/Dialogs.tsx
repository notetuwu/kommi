import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../../../api'
import { Button, CopyButton, Field, FormError, Modal } from '../../../ui'

function CodeInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <input
      className="input"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      inputMode="numeric"
      autoComplete="one-time-code"
      placeholder="123456"
      maxLength={12}
      autoFocus
      required
      style={{ fontSize: '1.2rem', letterSpacing: '0.2em', textAlign: 'center' }}
    />
  )
}

export function Setup({ onClose, onEnabled }: { onClose: () => void; onEnabled: () => void }) {
  const [secret, setSecret] = useState('')
  const [qr, setQr] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const setup = await api.twoFactorSetup()
        const { toDataURL } = await import('qrcode')
        const image = await toDataURL(setup.uri, { margin: 1, width: 220 })
        if (cancelled) return
        setSecret(setup.secret)
        setQr(image)
      } catch (err) {
        if (!cancelled) setError((err as Error).message)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      setRecoveryCodes((await api.twoFactorEnable(code)).recoveryCodes)
      onEnabled()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (recoveryCodes) {
    return (
      <Modal title="Save your recovery codes" onClose={onClose}>
        <div className="stack">
          <p className="muted small">
            If you ever lose your phone, each of these codes lets you log in once instead of the app code. They are
            shown only now - keep them somewhere safe, like a password manager or a printed note.
          </p>
          <div className="recovery-codes">
            {recoveryCodes.map((item) => (
              <code key={item}>{item}</code>
            ))}
          </div>
          <div className="modal-actions" style={{ marginTop: 4 }}>
            <CopyButton text={recoveryCodes.join('\n')} label="Copy codes" />
            <Button onClick={onClose}>I have saved them</Button>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title="Turn on two-step login" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <p className="muted small">
          1. Open an authenticator app (Google Authenticator, Authy, 1Password, Microsoft Authenticator...) and scan
          this code.
        </p>
        <div style={{ display: 'grid', placeItems: 'center', gap: 10 }}>
          {qr ? <img src={qr} alt="QR code for the authenticator app" width={220} height={220} style={{ borderRadius: 10 }} /> : <div style={{ width: 220, height: 220 }} />}
          {secret && (
            <span className="muted small" style={{ textAlign: 'center' }}>
              Can't scan? Type this key into the app:
              <code style={{ display: 'block', marginTop: 4, color: 'var(--ink)', letterSpacing: '0.08em', overflowWrap: 'anywhere' }}>
                {secret.match(/.{1,4}/g)?.join(' ')}
              </code>
            </span>
          )}
        </div>
        <Field label="2. Enter the 6-digit code the app shows">
          <CodeInput value={code} onChange={setCode} />
        </Field>
        <FormError message={error} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy} disabled={!secret}>
            Turn on
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function Disable({ onClose, onDisabled }: { onClose: () => void; onDisabled: () => void }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api.twoFactorDisable(code)
      onDisabled()
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal title="Turn off two-step login" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <Field label="Enter a code from your app (or a recovery code) to confirm">
          <CodeInput value={code} onChange={setCode} />
        </Field>
        <FormError message={error} />
        <div className="modal-actions" style={{ marginTop: 4 }}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={busy}>
            Turn off
          </Button>
        </div>
      </form>
    </Modal>
  )
}
