import { Package } from 'lucide-react'
import type { PublicTrack } from '../../../shared/types'
import { t } from '../../i18n'
import { formatDate, money } from '../../lib'

/** For a physical item: whether it has been sent, and how to follow it. Never the address. */
export function ShippingNote({ data, currency }: { data: PublicTrack; currency: string }) {
  const shipping = data.shipping
  if (!shipping) return null
  const link = /^https?:\/\/\S+$/i.test(shipping.tracking)

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Package /> {t('track.shipping.title')}
        </h3>
      </div>
      <p>
        {shipping.shippedAt
          ? t('track.shipping.sent', { date: formatDate(shipping.shippedAt) })
          : t('track.shipping.waiting')}
      </p>
      {shipping.shippedAt && shipping.tracking && (
        <p>
          {t('track.shipping.tracking')}:{' '}
          {link ? (
            <a href={shipping.tracking} target="_blank" rel="noopener noreferrer">
              {shipping.tracking}
            </a>
          ) : (
            <strong>{shipping.tracking}</strong>
          )}
        </p>
      )}
      {shipping.fee !== null && (
        <p className="muted small">{t('track.shipping.fee', { price: money(shipping.fee, currency) })}</p>
      )}
    </div>
  )
}
