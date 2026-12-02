import { t } from '../i18n'
import { ArrowLeft, Printer, SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import type { PublicTrack } from '../../shared/types'
import { api } from '../api'
import { formatDate, money } from '../lib'
import { useSite } from '../site'
import { Button, Empty, Loader } from '../ui'

/**
 * A receipt for one payment, made to be printed or saved as a PDF from the browser.
 * It shows what was paid, by whom and for what; anything a tax office wants on top
 * (an address, a tax note) comes from the artist's own receipt lines in Settings.
 */
export default function ReceiptPage() {
  const { code = '', paymentId = '' } = useParams()
  const { settings } = useSite().site
  const [data, setData] = useState<PublicTrack | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    api
      .track(code)
      .then((track) => !cancelled && setData(track))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [code])

  // Receipts are as private as the tracking page they belong to.
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  const payment = data?.payments.find((p) => p.id === Number(paymentId))
  if (!data && !failed) return <Loader />
  if (!data || !payment) {
    return (
      <div className="page container narrow">
        <div className="card">
          <Empty icon={SearchX} title={t('track.receipt.notFound')}>
            <Link to={code ? `/track/${code}` : '/'} className="btn sm secondary">
              {t('common.backHome')}
            </Link>
          </Empty>
        </div>
      </div>
    )
  }

  /** Everything paid up to and including this payment, which is what the receipt can vouch for. */
  const paidSoFar = data.payments.filter((p) => p.paidAt < payment.paidAt || (p.paidAt === payment.paidAt && p.id <= payment.id)).reduce((sum, p) => sum + p.amount, 0)
  const row = (label: string, value: string) => (
    <div className="kv">
      <span>{label}</span>
      <span className="tnum">{value}</span>
    </div>
  )

  return (
    <div className="page container narrow receipt-page">
      <div className="row between wrap no-print" style={{ marginBottom: 16 }}>
        <Link to={`/track/${data.code}`} className="back-link" style={{ margin: 0 }}>
          <ArrowLeft /> {t('track.receipt.back')}
        </Link>
        <Button size="sm" onClick={() => window.print()}>
          <Printer />
          {t('track.receipt.print')}
        </Button>
      </div>
      <div className="card receipt">
        <div className="row between wrap" style={{ alignItems: 'flex-start', gap: 20 }}>
          <div>
            <h1>{t('track.receipt.title')}</h1>
            <p className="muted small">
              {t('track.receipt.number')} R-{String(payment.id).padStart(5, '0')}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <strong>{settings.artistName}</strong>
            {settings.contact && <div className="muted small">{settings.contact}</div>}
            {data.receiptNote && <div className="muted small prewrap">{data.receiptNote}</div>}
          </div>
        </div>
        <div className="receipt-amount">
          <span className="muted small">{t('track.receipt.amount')}</span>
          <strong className="tnum">{money(payment.amount, settings.currency)}</strong>
        </div>
        {row(t('track.receipt.date'), formatDate(payment.paidAt))}
        {row(t('track.receipt.from'), data.clientName)}
        {row(t('track.receipt.for'), data.typeName ? `${data.title} (${data.typeName})` : data.title)}
        {payment.method && row(t('track.receipt.method'), payment.method)}
        {data.price !== null && row(t('track.receipt.price'), money(data.price, settings.currency))}
        {row(t('track.receipt.paidSoFar'), money(paidSoFar, settings.currency))}
      </div>
    </div>
  )
}
