import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CalendarDays, CircleCheck, SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import type { PublicTrack } from '../../shared/types'
import { queries } from '../api/queries'
import { t } from '../i18n'
import { formatDate } from '../lib'
import { useLive } from '../live'
import { PublicShell, useSite } from '../site'
import { useStages } from '../stages/stages'
import { Empty, Loader, StatusBadge, Stepper } from '../ui'
import { AwayNotice } from './home/AwayNotice'
import { useCardReturn } from './track/CardPay'
import { Conversation } from './track/Conversation'
import { Extras, extraTitle } from './track/Extras'
import { FilesCard } from './track/FilesCard'
import { LoyaltyCard } from './track/LoyaltyCard'
import { PaymentCard } from './track/PaymentCard'
import { ReviewForm } from './track/ReviewForm'
import { RightsCard } from './track/RightsCard'
import { ShippingNote } from './track/ShippingNote'

export default function Track() {
  const { code = '' } = useParams()
  // Set when the client arrived from their own page, so they can get back to it.
  const clientToken = useSearchParams()[0].get('c')
  /** They just arrived from the link in their confirmation email. */
  const justConfirmed = (useLocation().state as { confirmed?: boolean } | null)?.confirmed === true
  const { site } = useSite()
  const { currency, contact } = site.settings
  const cache = useQueryClient()
  const { data, error } = useQuery(queries.track(code))
  const stages = useStages(data?.process)
  const { queryKey } = queries.track(code)
  const setData = (track: PublicTrack) => cache.setQueryData(queryKey, track)
  /** The amount just paid online on this visit, for the thank-you note. */
  const [justPaid, setJustPaid] = useState<number | null>(null)

  useCardReturn(code, (track, amount) => {
    setData(track)
    setJustPaid(amount)
  })

  // New messages, status changes and payments show up by themselves, without reloading the page.
  useLive(queries.trackPulse(code), queryKey, !!data)

  // Tracking pages are private: keep them out of search engines.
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
            <Empty icon={SearchX} title={t('track.notFoundTitle')}>
              <span style={{ display: 'block', marginBottom: 14 }}>
                {error.message} {t('track.notFoundHint')}
              </span>
              <Link to="/" className="btn sm secondary">
                {t('common.backHome')}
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

  const StatusIcon = stages.icon(data.status)
  const stopped = data.status === 'declined' || data.status === 'cancelled'
  const remaining = data.price === null ? null : Math.max(0, data.price - data.paid)

  return (
    <PublicShell>
      <div className="page container narrow">
        {clientToken && (
          <Link to={`/client/${clientToken}`} className="back-link">
            <ArrowLeft /> {t('track.back')}
          </Link>
        )}
        {justConfirmed && (
          <div className="card pad row" style={{ marginBottom: 16 }} role="status">
            <CircleCheck style={{ width: 20, height: 20, flex: 'none', color: 'var(--accent-ink)' }} />
            <span>
              <strong>{t('track.confirmedTitle')}</strong>
              <span className="muted small" style={{ display: 'block' }}>
                {t('track.confirmedText')}
              </span>
            </span>
          </div>
        )}
        <div className="card track-hero">
          <div className="row between wrap">
            <StatusBadge status={data.status} process={data.process} />
            <span className="muted small">{t('track.requested', { date: formatDate(data.createdAt) })}</span>
          </div>
          <h1>{data.title}</h1>
          <p className="muted">
            {data.typeName ? `${data.typeName} · ` : ''}
            {t('track.for', { name: data.clientName })}
          </p>
          {data.addons.length > 0 && (
            <p className="muted small" style={{ marginTop: 4 }}>
              {t('track.extras')}: {data.addons.map(extraTitle).join(', ')}
            </p>
          )}

          {!stopped && (
            <div style={{ marginTop: 28 }}>
              <Stepper status={data.status} process={data.process} />
            </div>
          )}

          <div className="track-status">
            <StatusIcon style={{ width: 20, height: 20, flex: 'none', color: 'var(--accent-ink)' }} />
            <span>
              <strong>{stages.name(data.status)}.</strong> {stages.about(data.status)}
            </span>
          </div>
          {!stopped && data.status !== 'completed' && <AwayNotice />}
          <Extras data={data} currency={currency} />
        </div>

        {data.files.length > 0 && <FilesCard data={data} remaining={remaining} currency={currency} />}
        <LoyaltyCard data={data} />
        <div className="track-grid">
          <div className="stack">
            <Conversation data={data} artist={site.settings.artistName} />
            {data.canReview && <ReviewForm code={data.code} name={data.clientName} />}
          </div>

          <div className="stack">
            <PaymentCard
              data={data}
              remaining={remaining}
              justPaid={justPaid}
              onPaid={(track, amount) => {
                setData(track)
                setJustPaid(amount)
              }}
            />

            <ShippingNote data={data} currency={currency} />
            <RightsCard data={data} />

            {data.dueDate && !stopped && (
              <div className="card pad row">
                <CalendarDays style={{ width: 18, height: 18, color: 'var(--muted)' }} />
                <span>
                  <span className="muted small" style={{ display: 'block' }}>
                    {t('track.delivery')}
                  </span>
                  <strong>{formatDate(data.dueDate)}</strong>
                </span>
              </div>
            )}
          </div>
        </div>

        {contact && (
          <p className="muted small" style={{ marginTop: 20, textAlign: 'center' }}>
            {t('track.questions', { contact })}
          </p>
        )}
        {data.termsAcceptedAt && data.termsText && (
          <details className="terms-record">
            <summary className="muted small">
              {t('track.terms.accepted', { date: formatDate(data.termsAcceptedAt) })} <u>{t('track.terms.show')}</u>
            </summary>
            <p className="card pad prewrap muted small">{data.termsText}</p>
          </details>
        )}
      </div>
    </PublicShell>
  )
}
