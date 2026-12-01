import { t } from '../../i18n'
import { CircleCheck, ExternalLink, Wallet } from 'lucide-react'
import type { PublicTrack } from '../../../shared/types'
import { money } from '../../lib'
import { PayPalCheckout } from '../../paypal'
import { useSite } from '../../site'
import { PayBar } from '../../ui'

interface Props {
  data: PublicTrack
  /** What is still owed, or null while there is no price. */
  remaining: number | null
  /** The amount just paid with PayPal on this visit, for the thank-you note. */
  justPaid: number | null
  onPaid: (track: PublicTrack, amount: number) => void
}

/** Price, what has been paid, and a way to pay the rest. */
export function PaymentCard({ data, remaining, justPaid, onPaid }: Props) {
  const { site } = useSite()
  const { currency, paypalMe } = site.settings
  const stopped = data.status === 'declined' || data.status === 'cancelled'
  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <Wallet /> {t('track.payment.title')}
        </h3>
      </div>
      {data.price === null ? (
        <p className="muted small">{t('track.payment.noPrice')}</p>
      ) : (
        <>
          <PayBar paid={data.paid} price={data.price} />
          <div style={{ marginTop: 12 }}>
            <div className="kv">
              <span>{t('track.payment.price')}</span>
              <span className="tnum">{money(data.price, currency)}</span>
            </div>
            <div className="kv">
              <span>{t('track.payment.paid')}</span>
              <span className="tnum">{money(data.paid, currency)}</span>
            </div>
            <div className="kv total">
              <span>{t('track.payment.remaining')}</span>
              <span className="tnum">{remaining === 0 ? t('common.paidInFull') : money(remaining!, currency)}</span>
            </div>
          </div>
          {justPaid !== null && (
            <div className="track-status" style={{ margin: '14px 0 0' }} role="status">
              <CircleCheck style={{ width: 18, height: 18, flex: 'none', color: 'var(--accent-ink)' }} />
              <span>
                <strong>{t('track.payment.thanks')}</strong> {justPaid ? t('track.payment.arrivedAmount', { amount: money(justPaid, currency) }) : t('track.payment.arrived')}
              </span>
            </div>
          )}
          {site.paypalClientId && remaining! > 0 && !stopped && (
            <PayPalCheckout
              code={data.code}
              clientId={site.paypalClientId}
              currency={currency}
              remaining={remaining!}
              onPaid={onPaid}
            />
          )}
          {!site.paypalClientId && paypalMe && remaining! > 0 && !stopped && (
            <>
              <a
                className="btn block"
                style={{ marginTop: 16 }}
                href={`https://paypal.me/${paypalMe}/${(remaining! / 100).toFixed(2)}${currency}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('track.payment.payWith', { amount: money(remaining!, currency) })}
                <ExternalLink />
              </a>
              <p className="muted small" style={{ marginTop: 8 }}>
                {t('track.payment.depositHint')}
              </p>
            </>
          )}
        </>
      )}
    </div>
  )
}
