import { t } from '../i18n'
import { BellOff, Check } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { api } from '../api'
import { PublicShell } from '../site'
import { Button, Empty, FormError } from '../ui'

/**
 * Where the "leave the waitlist" link in an email leads. Leaving takes one press of a button and
 * does not happen by merely opening the page, because mail programs open links on their own to check them.
 */
export default function Leave() {
  const { token = '' } = useParams()
  const [busy, setBusy] = useState(false)
  const [left, setLeft] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const leave = async () => {
    setBusy(true)
    setError(null)
    try {
      await api.leaveWaitlist(token)
      setLeft(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <PublicShell>
      <div className="page container narrow">
        <div className="card">
          {left ? (
            <Empty icon={Check} title={t('home.waitlist.leftTitle')}>
              <span style={{ display: 'block', marginBottom: 14 }}>{t('home.waitlist.leftText')}</span>
              <Link to="/" className="btn sm secondary">
                {t('common.backHome')}
              </Link>
            </Empty>
          ) : (
            <Empty icon={BellOff} title={t('home.waitlist.leaveTitle')}>
              <span style={{ display: 'block', marginBottom: 14 }}>{t('home.waitlist.leaveText')}</span>
              <Button size="sm" loading={busy} onClick={() => void leave()}>
                {t('home.waitlist.leaveButton')}
              </Button>
              <FormError message={error} />
            </Empty>
          )}
        </div>
      </div>
    </PublicShell>
  )
}
