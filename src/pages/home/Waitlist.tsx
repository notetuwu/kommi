import { t } from '../../i18n'
import { BellRing, Check } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '../../api'
import { useSite } from '../../site'
import { Button, FormError } from '../../ui'

/** Shown while no request can be sent: leave an email address, get told when commissions open again. */
export function WaitlistBox() {
  const { site } = useSite()
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const taking = site.settings.open && !site.full
  if (!site.waitlist || taking) return null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api.joinWaitlist(email, website)
      setDone(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="waitlist card">
      <div className="waitlist-icon">{done ? <Check /> : <BellRing />}</div>
      {done ? (
        <p role="status">{t('home.waitlist.done')}</p>
      ) : (
        <form className="grow stack tight" onSubmit={submit}>
          <div>
            <h3>{t('home.waitlist.title')}</h3>
            <p className="muted small">{t('home.waitlist.text')}</p>
          </div>
          <div className="track-form">
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={160} autoComplete="email" placeholder="you@example.com" aria-label={t('home.waitlist.email')} />
            <Button type="submit" loading={busy}>
              {t('home.waitlist.button')}
            </Button>
          </div>
          {/* Spam trap: hidden from people, tempting for bots. */}
          <div className="hp" aria-hidden="true">
            <label>
              Website
              <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
          </div>
          <FormError message={error} />
        </form>
      )}
    </div>
  )
}
