import { CreditCard, Wallet } from 'lucide-react'
import { t } from '../../i18n'
import { useSite } from '../../site'

/**
 * How a commission is paid for, shown before the request is written: the ways the artist has set up, and
 * the deposit, if there is one. Nothing is shown where the artist has set up neither.
 */
export function Payment() {
  const { settings, paypalClientId, stripe } = useSite().site
  const paypal = !!(paypalClientId || settings.paypalMe)
  if (!paypal && !stripe && settings.depositPercent <= 0) return null

  return (
    <div className="pay-preview">
      <strong>{t('request.payTitle')}</strong>
      {(paypal || stripe) && (
        <div className="row wrap">
          {paypal && (
            <span className="chip">
              <Wallet /> PayPal
            </span>
          )}
          {stripe && (
            <span className="chip">
              <CreditCard /> {t('request.payCard')}
            </span>
          )}
        </div>
      )}
      <p className="muted small">
        {t('request.payLater')}
        {settings.depositPercent > 0 && ` ${t('request.payDeposit', { percent: settings.depositPercent })}`}
      </p>
    </div>
  )
}
