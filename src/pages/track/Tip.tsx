import { useState } from 'react'
import { t } from '../../i18n'
import { fromCents, money, toCents } from '../../lib'

interface Props {
  /** What is being paid, in cents: a tip in percent is a share of this. */
  amount: number
  currency: string
  /** The tip in cents. */
  value: number
  onChange: (tip: number) => void
}

const SHARES = [10, 15, 20]

/** A tip on top of a payment: none, a share of what is paid, or an amount of the client's own. */
export function Tip({ amount, currency, value, onChange }: Props) {
  /** The share picked, 0 for none, or 'own' while the client types an amount. */
  const [picked, setPicked] = useState<number | 'own'>(0)
  const [own, setOwn] = useState('')

  const pick = (share: number) => {
    setPicked(share)
    onChange(Math.round((amount * share) / 100))
  }

  return (
    <div className="tip">
      <div className="row between">
        <span className="small" style={{ fontWeight: 600 }}>
          {t('track.payment.tip')}
        </span>
        <span className="tnum small">{value > 0 ? `+${money(value, currency)}` : ''}</span>
      </div>
      <div className="tip-options">
        <button type="button" aria-pressed={picked === 0} onClick={() => pick(0)}>
          {t('track.payment.noTip')}
        </button>
        {SHARES.map((share) => (
          <button key={share} type="button" aria-pressed={picked === share} onClick={() => pick(share)}>
            {share}%
          </button>
        ))}
        <input
          className="input"
          value={own}
          inputMode="decimal"
          placeholder={t('track.payment.ownTip', { currency })}
          aria-label={t('track.payment.ownTip', { currency })}
          data-on={picked === 'own'}
          onFocus={() => {
            setPicked('own')
            onChange(toCents(own || '0') ?? 0)
          }}
          onChange={(e) => {
            setOwn(e.target.value)
            setPicked('own')
            onChange(Math.max(0, toCents(e.target.value || '0') ?? 0))
          }}
        />
      </div>
      {value > 0 && (
        <span className="muted small">{t('track.payment.withTip', { amount: money(amount + value, currency) })}</span>
      )}
      {picked === 'own' && own && toCents(own) === null && (
        <span className="muted small">{t('track.payment.tipNumber', { example: fromCents(500) })}</span>
      )}
    </div>
  )
}
