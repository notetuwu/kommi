import { ChevronDown, Gift } from 'lucide-react'
import { useState } from 'react'
import type { PublicTrack } from '../../../shared/types'
import { t } from '../../i18n'
import { LoyaltyView } from '../../loyalty/LoyaltyView'
import { cardPictureStyle } from '../../loyalty/picture'

/** Whether the client last left the card pulled out, kept on their device. */
const STORAGE_KEY = 'loyalty-open'

/**
 * The client's loyalty card, once their commission is accepted and the artist has one. It sits in a
 * pocket as a slim strip, with the card peeking out, and slides out in full when tapped.
 */
export function LoyaltyCard({ data }: { data: PublicTrack }) {
  const [open, setOpen] = useState(() => localStorage.getItem(STORAGE_KEY) === '1')
  if (!data.loyalty) return null

  const { look, filled, ready } = data.loyalty
  const picture = cardPictureStyle(look)
  const flip = () => {
    localStorage.setItem(STORAGE_KEY, open ? '0' : '1')
    setOpen(!open)
  }

  return (
    <div className={`card loyalty-pocket ${open ? 'open' : ''}`} style={{ marginTop: 16 }}>
      <button type="button" className="pocket-strip" aria-expanded={open} onClick={flip}>
        <span className="pocket-card" style={picture} aria-hidden />
        <span className="grow">
          <strong>{look.name}</strong>
          <span className="muted small" style={{ display: 'block' }}>
            {t('loyalty.points', { filled, size: look.size })}
          </span>
        </span>
        {ready.length > 0 && (
          <span className="chip pocket-ready" title={t('loyalty.ready')}>
            <Gift /> <span className="pocket-ready-text">{t('loyalty.ready')}</span>
          </span>
        )}
        <ChevronDown className="pocket-chevron" />
      </button>

      <div className="pocket-body">
        <div className="pocket-inner">
          <div className="pocket-content">
            <LoyaltyView progress={data.loyalty} />
          </div>
        </div>
      </div>
    </div>
  )
}
