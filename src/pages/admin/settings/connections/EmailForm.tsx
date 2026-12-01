import { useState, type FormEvent } from 'react'
import type { Connections } from '../../../../../shared/types'
import { api } from '../../../../api'
import { Button, Field, FormError, useToast } from '../../../../ui'
import type { FormProps } from './Card'
import { SERVICES, type ServiceKey } from './emailServices'

/** Picks the service this connection was made with, to reopen the form where it was left. */
function serviceOf(email: Connections['email']): ServiceKey {
  if (!email.on) return 'brevo'
  if (email.provider !== 'smtp') return email.provider
  return email.host === SERVICES.gmail.host ? 'gmail' : 'smtp'
}

/** Connects email. Saving sends a real test message first, so a typo never fails silently later. */
export function EmailForm({ email, onSaved }: FormProps & { email: Connections['email'] }) {
  const toast = useToast()
  const [service, setService] = useState<ServiceKey>(serviceOf(email))
  const [form, setForm] = useState({ host: email.host, port: String(email.port || 587), user: email.user, secret: '', from: email.from, notify: email.notify })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const chosen = SERVICES[service]
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      // With Gmail the login and the sender are the same address, so it is asked for once.
      const gmail = service === 'gmail'
      const saved = await api.saveEmail({
        provider: chosen.provider,
        host: chosen.host ?? form.host,
        port: chosen.host ? 587 : Number(form.port),
        user: gmail ? form.from : form.user,
        secret: form.secret,
        from: form.from,
        notify: form.notify || form.from,
      })
      toast(`Email is connected. A test message is on its way to ${saved.email.notify}.`)
      onSaved(saved)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      <div className="segmented" role="group" aria-label="Email service">
        {(Object.keys(SERVICES) as ServiceKey[]).map((key) => (
          <button key={key} type="button" aria-pressed={service === key} onClick={() => setService(key)}>
            {SERVICES[key].label}
          </button>
        ))}
      </div>
      <p className="muted small">{chosen.about}</p>
      {chosen.steps}
      <div className="form-grid">
        {service === 'smtp' && (
          <>
            <Field label="Mail server (host)">
              <input className="input" value={form.host} onChange={set('host')} placeholder="smtp.example.com" required />
            </Field>
            <Field label="Port" hint="Usually 587.">
              <input className="input" value={form.port} onChange={set('port')} inputMode="numeric" required />
            </Field>
            <Field label="Username" className="full">
              <input className="input" value={form.user} onChange={set('user')} autoComplete="off" />
            </Field>
          </>
        )}
        <Field label={chosen.secretLabel} className="full" hint={email.hasSecret ? 'Leave empty to keep the one that is saved.' : undefined}>
          <input className="input" type="password" value={form.secret} onChange={set('secret')} autoComplete="off" required={!email.hasSecret} />
        </Field>
        <Field label="Send emails from" hint={chosen.fromHint}>
          <input className="input" type="email" value={form.from} onChange={set('from')} placeholder="you@example.com" required />
        </Field>
        <Field label="Send my notifications to" hint="New requests, reviews and payments. Empty uses the address on the left.">
          <input className="input" type="email" value={form.notify} onChange={set('notify')} placeholder="you@example.com" />
        </Field>
      </div>
      <FormError message={error} />
      <div>
        <Button type="submit" loading={busy}>
          Connect and send a test email
        </Button>
      </div>
    </form>
  )
}
