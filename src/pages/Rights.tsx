import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, SearchX } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { queries } from '../api/queries'
import { t } from '../i18n'
import { formatDate } from '../lib'
import { PublicShell } from '../site'
import { Empty, Loader } from '../ui'

/** Says what may be done with a finished piece. Anyone the client gives the link to can check it here. */
export default function Rights() {
  const { code = '' } = useParams()
  const { data, isError } = useQuery(queries.rights(code))

  useEffect(() => {
    const meta = document.createElement('meta')

    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)

    return () => meta.remove()
  }, [])

  if (!data && !isError) return <Loader />

  const row = (label: string, value: string | null) =>
    value && (
      <div className="kv">
        <span>{label}</span>
        <span>{value}</span>
      </div>
    )

  return (
    <PublicShell>
      <div className="page container narrow">
        {!data ? (
          <div className="card">
            <Empty icon={SearchX} title={t('track.rights.notFound')}>
              <Link to="/" className="btn sm secondary">
                {t('common.backHome')}
              </Link>
            </Empty>
          </div>
        ) : (
          <div className="card receipt">
            <p className="row muted small">
              <BadgeCheck style={{ width: 18, height: 18, color: 'var(--ok)' }} />
              {t('track.rights.valid', { artist: data.artist })}
            </p>
            <h1 style={{ margin: '10px 0 16px' }}>{data.name}</h1>
            <p className="prewrap" style={{ marginBottom: 22 }}>
              {data.body}
            </p>
            {row(t('track.rights.artist'), data.artist)}
            {row(t('track.rights.client'), data.clientName)}
            {row(t('track.rights.piece'), data.title ?? (data.typeName || null))}
            {row(t('track.rights.date'), formatDate(data.date))}
          </div>
        )}
      </div>
    </PublicShell>
  )
}
