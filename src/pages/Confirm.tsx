import { t } from '../i18n'
import { MailX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api'
import { PublicShell } from '../site'
import { Empty, Loader } from '../ui'

/** Where the link in the confirmation email leads: confirms the request and opens its tracking page. */
export default function Confirm() {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

  // The link is a secret until it has been used; keep it out of search engines.
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  useEffect(() => {
    let cancelled = false
    api
      .confirmRequest(token)
      .then(({ code }) => !cancelled && navigate(`/track/${code}`, { replace: true, state: { confirmed: true } }))
      .catch((err: Error) => !cancelled && setError(err.message))
    return () => {
      cancelled = true
    }
  }, [token, navigate])

  return (
    <PublicShell>
      {error ? (
        <div className="page container narrow">
          <div className="card">
            <Empty icon={MailX} title={t('request.confirm.failedTitle')}>
              <span style={{ display: 'block', marginBottom: 14 }}>{error}</span>
              <Link to="/request" className="btn sm secondary">
                {t('request.confirm.backToForm')}
              </Link>
            </Empty>
          </div>
        </div>
      ) : (
        <Loader />
      )}
    </PublicShell>
  )
}
