import { t } from '../../i18n'
import { useSite } from '../../site'
import { PayMarks } from './PayMarks'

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
      <PayMarks />
      <p className="muted small">
        {t('request.payLater')}
        {settings.depositPercent > 0 && ` ${t('request.payDeposit', { percent: settings.depositPercent })}`}
      </p>
    </div>
  )
}
