import { t } from '../i18n'
import { MailCheck, MailSearch } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '../api'
import { PublicShell, useSite } from '../site'
import { Button, Field, FormError } from '../ui'

/** "Find my commissions": emails a client the link to their own page. */
export default function Find() {
  const { site } = useSite()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ sent: boolean; message: string } | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      setResult(await api.lookup(email))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <PublicShell>
      <div className="page container narrow" style={{ maxWidth: 520 }}>
        {result?.sent ? (
          <div className="card pad stack" style={{ alignItems: 'flex-start', padding: 30 }}>
            <div className="success-mark">
              <MailCheck />
            </div>
            <div>
              <h1 className="page-title" style={{ fontSize: '1.9rem' }}>
                {t('request.find.inbox')}
              </h1>
              <p className="muted">{result.message}</p>
            </div>
          </div>
        ) : (
          <form className="card pad stack" onSubmit={submit} style={{ padding: 30 }}>
            <div className="step-num" style={{ marginBottom: 0 }}>
              <MailSearch />
            </div>
            <div>
              <h1 className="page-title" style={{ fontSize: '1.9rem' }}>
                {t('request.find.title')} </h1>
              <p className="muted">
                {t('request.find.intro')}
              </p>
            </div>
            <Field label={t('request.find.email')}>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus required />
            </Field>
            <FormError message={error ?? (result && !result.sent ? result.message : null)} />
            <Button type="submit" block loading={busy}>
              {t('request.find.send')}
            </Button>
            <p className="muted small">
              {t('request.find.other')}{' '}
              {site.settings.contact ? t('request.find.message', { contact: site.settings.contact }) : t('request.find.ask')}
            </p>
          </form>
        )}
      </div>
    </PublicShell>
  )
}
