import { useQuery } from '@tanstack/react-query'
import { MailX } from 'lucide-react'
import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { queries } from '../api/queries'
import { t } from '../i18n'
import { PublicShell } from '../site'
import { Empty, Loader } from '../ui'

/** Where the link in the confirmation email leads: confirms the request and opens its tracking page. */
export default function Confirm() {
  const { token = '' } = useParams()
  const { data, error } = useQuery(queries.confirmRequest(token))

  // The link is a secret until it has been used; keep it out of search engines.
  useEffect(() => {
    const meta = document.createElement('meta')

    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)

    return () => meta.remove()
  }, [])

  if (data) return <Navigate to={`/track/${data.code}`} replace state={{ confirmed: true }} />

  return (
    <PublicShell>
      {error ? (
        <div className="page container narrow">
          <div className="card">
            <Empty icon={MailX} title={t('request.confirm.failedTitle')}>
              <span style={{ display: 'block', marginBottom: 14 }}>{error.message}</span>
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
