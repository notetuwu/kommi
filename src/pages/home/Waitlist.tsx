import { BellRing } from 'lucide-react'
import { t } from '../../i18n'
import { useSite } from '../../site'
import { JoinForm } from './JoinForm'

/** Shown while no request can be sent: leave an email address, get told when commissions open again. */
export function WaitlistBox() {
  const { site } = useSite()
  const taking = site.taking && !site.full
  if (!site.waitlist || taking) return null

  return (
    <div className="waitlist card">
      <div className="waitlist-icon">
        <BellRing />
      </div>
      <JoinForm joined={() => t('home.waitlist.done')}>
        <div>
          <h3>{t('home.waitlist.title')}</h3>
          <p className="muted small">{t('home.waitlist.text')}</p>
        </div>
      </JoinForm>
    </div>
  )
}
