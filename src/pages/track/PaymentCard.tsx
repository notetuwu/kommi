import { CircleCheck, ExternalLink, HandCoins, Receipt, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { PublicTrack } from '../../../shared/types'
import { t } from '../../i18n'
import { formatDate, money } from '../../lib'
import { PayPalCheckout } from '../../services/paypal'
import { useSite } from '../../site'
import { Button, PayBar } from '../../ui'
import { PayMarks } from '../request/PayMarks'
import { CardPayButton } from './CardPay'
import { Tip } from './Tip'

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
  /** PayPal's buttons take up a lot of room, so they only appear once the client wants to pay. */
  const [paying, setPaying] = useState(false)
  const { currency, paypalMe, contact } = site.settings
  const stopped = data.status === 'declined' || data.status === 'cancelled'
  /** What is still missing from the deposit. While that is open, it is the amount offered to pay first. */
  const depositOwing = Math.max(0, data.deposit - data.paid)
  /** What is left to pay; nothing while no price is set. */
  const owed = remaining ?? 0
  const toPay = depositOwing || owed
  const [tip, setTip] = useState(0)
  /** A tip can be added where money is taken on this page and the artist takes tips. */
  const payable = owed > 0 && !stopped && (!!site.paypalClientId || site.stripe || !!paypalMe)
  const takesTips = site.settings.tips && (!!site.paypalClientId || site.stripe) && owed > 0 && !stopped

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
            {data.deposit > 0 && (
              <div className="kv">
                <span>{t('track.payment.deposit')}</span>
                <span className="tnum">
                  {money(data.deposit, currency)}
                  {depositOwing === 0 && (
                    <span className="chip" style={{ marginLeft: 8 }}>
                      {t('track.payment.depositPaid')}
                    </span>
                  )}
                </span>
              </div>
            )}
            <div className="kv">
              <span>{t('track.payment.paid')}</span>
              <span className="tnum">{money(data.paid, currency)}</span>
            </div>
            <div className="kv total">
              <span>{t('track.payment.remaining')}</span>
              <span className="tnum">{owed === 0 ? t('common.paidInFull') : money(owed, currency)}</span>
            </div>
          </div>
          {depositOwing > 0 && !stopped && (
            <div className="track-status" style={{ margin: '14px 0 0' }}>
              <HandCoins style={{ width: 18, height: 18, flex: 'none', color: 'var(--accent-ink)' }} />
              <span>{t('track.payment.depositDue', { amount: money(depositOwing, currency) })}</span>
            </div>
          )}
          {justPaid !== null && (
            <div className="track-status" style={{ margin: '14px 0 0' }} role="status">
              <CircleCheck style={{ width: 18, height: 18, flex: 'none', color: 'var(--accent-ink)' }} />
              <span>
                <strong>{t('track.payment.thanks')}</strong>{' '}
                {justPaid
                  ? t('track.payment.arrivedAmount', { amount: money(justPaid, currency) })
                  : t('track.payment.arrived')}
              </span>
            </div>
          )}
          {owed > 0 && !stopped && !paying && <PayMarks />}
          {takesTips && <Tip amount={toPay} currency={currency} value={tip} onChange={setTip} />}
          {site.paypalClientId && owed > 0 && !stopped && !paying && (
            <Button block style={{ marginTop: 16 }} onClick={() => setPaying(true)}>
              {t('track.payment.pay', { amount: money(toPay + tip, currency) })}
            </Button>
          )}
          {site.paypalClientId && owed > 0 && !stopped && paying && (
            <PayPalCheckout
              code={data.code}
              clientId={site.paypalClientId}
              currency={currency}
              remaining={owed}
              suggested={toPay}
              tip={tip}
              onPaid={(track, amount) => {
                setPaying(false)
                onPaid(track, amount)
              }}
            />
          )}
          {site.stripe && owed > 0 && !stopped && !paying && (
            <CardPayButton
              code={data.code}
              amount={toPay}
              tip={tip}
              label={t('track.payment.card', { amount: money(toPay + tip, currency) })}
              primary={!site.paypalClientId}
            />
          )}
          {!site.paypalClientId && paypalMe && owed > 0 && !stopped && (
            <>
              <a
                className="btn block"
                style={{ marginTop: 16 }}
                href={`https://paypal.me/${paypalMe}/${(toPay / 100).toFixed(2)}${currency}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('track.payment.payWith', { amount: money(toPay, currency) })}
                <ExternalLink />
              </a>
              <p className="muted small" style={{ marginTop: 8 }}>
                {t('track.payment.depositHint')}
              </p>
            </>
          )}
          {payable && contact && site.settings.otherWays && (
            <p className="muted small" style={{ marginTop: 12 }}>
              {t('track.payment.noneWork', { contact })}
            </p>
          )}
        </>
      )}
      {data.payments.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <span className="label">{t('track.payment.history')}</span>
          {data.payments.map((payment) => (
            <div key={payment.id} className="kv">
              <span>
                {formatDate(payment.paidAt)} · <span className="tnum">{money(payment.amount, currency)}</span>
              </span>
              <Link to={`/track/${data.code}/receipt/${payment.id}`} className="receipt-link">
                <Receipt />
                {t('track.payment.receipt')}
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
