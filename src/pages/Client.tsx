import { useQuery } from '@tanstack/react-query'
import { ArrowRight, SearchX } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { queries } from '../api/queries'
import { t } from '../i18n'
import { formatDate, money } from '../lib'
import { PublicShell, useSite } from '../site'
import { Empty, Loader, PayBar, StatusBadge } from '../ui'

/** A client's private page: all of their commissions in one place. */
export default function Client() {
  const { token = '' } = useParams()
  const { site } = useSite()
  const { currency } = site.settings
  const { data, error } = useQuery(queries.clientPage(token))

  // Private page: keep it out of search engines.
  useEffect(() => {
    const meta = document.createElement('meta')

    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)

    return () => meta.remove()
  }, [])

  if (error && !data) {
    return (
      <PublicShell>
        <div className="page container narrow">
          <div className="card">
            <Empty icon={SearchX} title={t('request.client.notFound')}>
              <span style={{ display: 'block', marginBottom: 14 }}>{error.message}</span>
              <Link to="/find" className="btn sm secondary">
                {t('request.find.title')}
              </Link>
            </Empty>
          </div>
        </div>
      </PublicShell>
    )
  }

  if (!data) {
    return (
      <PublicShell>
        <Loader />
      </PublicShell>
    )
  }

  return (
    <PublicShell>
      <div className="page container narrow">
        <h1 className="page-title">{t('request.client.title', { name: data.name })}</h1>
        <p className="muted" style={{ marginBottom: 26 }}>
          {data.commissions.length === 1
            ? t('request.client.one')
            : t('request.client.many', { count: data.commissions.length })}{' '}
          {t('request.client.keepPrivate')}
        </p>

        <div className="client-list">
          {data.commissions.map((c) => (
            <Link key={c.code} to={`/track/${c.code}?c=${token}`} className="client-item card">
              <div className="row between wrap">
                <StatusBadge status={c.status} process={c.process} />
                <span className="muted small">{formatDate(c.createdAt)}</span>
              </div>
              <div className="row between">
                <span>
                  <span className="title">{c.title}</span>
                  {c.typeName && (
                    <span className="muted small" style={{ display: 'block' }}>
                      {c.typeName}
                    </span>
                  )}
                </span>
                <ArrowRight style={{ width: 18, height: 18, flex: 'none', color: 'var(--accent-ink)' }} />
              </div>
              {c.price !== null && (
                <div>
                  <PayBar paid={c.paid} price={c.price} />
                  <div className="muted small" style={{ marginTop: 6 }}>
                    {c.paid >= c.price
                      ? t('common.paidInFull')
                      : t('request.client.paidOf', { paid: money(c.paid, currency), price: money(c.price, currency) })}
                  </div>
                </div>
              )}
            </Link>
          ))}
        </div>
      </div>
    </PublicShell>
  )
}
